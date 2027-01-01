using System.Collections;
using UnityEngine;
using RoadRashUnity.CameraSystem;

namespace RoadRashUnity.Combat
{
    public enum WeaponType { Fist, LeadPipe, HeavyChain, Machete }

    /// <summary>
    /// Hệ thống chiến đấu đường phố thô bạo (Road Rash / Road Redemption):
    /// - Đánh trái/phải có tầm quét vật lý (OverlapSphere)
    /// - Đá ngang (Kick) đẩy văng xe đối thủ sang làn ngược chiều / cột điện
    /// - Tóm cổ áo (Grab) kéo lê đối thủ cạnh xe để ép vào chướng ngại vật
    /// - Đỡ đòn (Parry) đúng lúc để cướp vũ khí + Hitstop 40ms
    /// - Kích hoạt Ragdoll thật khi HP về 0
    /// </summary>
    public class StreetCombatSystem : MonoBehaviour
    {
        [Header("Stats & Weapon")]
        public WeaponType currentWeapon = WeaponType.LeadPipe;
        public float maxHp = 100f;
        public float meleeRange = 2.6f;
        public float meleeDamage = 32f;
        public float kickShoveForce = 22f;
        public float parryWindow = 0.45f;

        [Header("References")]
        public Animator riderAnimator;
        public Collider[] ragdollColliders;
        public Rigidbody[] ragdollBodies;
        public GrittyChaseCamera chaseCam;
        public ParticleSystem bloodAndSparksFX;

        public float CurrentHp { get; private set; }
        public bool IsKnockedDown { get; private set; }
        public bool IsParrying => parryTimer > 0f;

        private float attackCooldown;
        private float parryTimer;
        private StreetCombatSystem grabbedTarget;

        private void Awake()
        {
            CurrentHp = maxHp;
            SetRagdoll(false);
        }

        private void Update()
        {
            if (attackCooldown > 0f) attackCooldown -= Time.deltaTime;
            if (parryTimer > 0f) parryTimer -= Time.deltaTime;

            // Keep grabbed enemy locked alongside our bike so we can slam them into poles/cars
            if (grabbedTarget != null)
            {
                if (grabbedTarget.IsKnockedDown || Vector3.Distance(transform.position, grabbedTarget.transform.position) > 3.5f)
                {
                    grabbedTarget = null;
                }
                else
                {
                    float side = Mathf.Sign(Vector3.Dot(grabbedTarget.transform.position - transform.position, transform.right));
                    Vector3 lockPos = transform.position + transform.right * (side * 1.45f);
                    grabbedTarget.transform.position = Vector3.Lerp(grabbedTarget.transform.position, lockPos, Time.deltaTime * 12f);
                }
            }
        }

        public void TriggerMelee(int side) // -1 = Left, 1 = Right, 0 = Auto-detect nearest
        {
            if (IsKnockedDown || attackCooldown > 0f) return;
            attackCooldown = 0.48f;

            StreetCombatSystem target = FindNearestTarget(side);
            int swingDir = side != 0 ? side : (target != null && Vector3.Dot(target.transform.position - transform.position, transform.right) < 0 ? -1 : 1);

            if (riderAnimator != null)
                riderAnimator.SetTrigger(swingDir < 0 ? "SwingLeft" : "SwingRight");

            if (target != null)
                ApplyHit(target, meleeDamage, swingDir * 8f);
        }

        public void TriggerKick(int side = 0)
        {
            if (IsKnockedDown || attackCooldown > 0f) return;
            attackCooldown = 0.42f;

            StreetCombatSystem target = FindNearestTarget(side);
            if (target == null) return;

            int kickDir = Vector3.Dot(target.transform.position - transform.position, transform.right) >= 0 ? 1 : -1;
            if (riderAnimator != null)
                riderAnimator.SetTrigger(kickDir < 0 ? "KickLeft" : "KickRight");

            ApplyHit(target, 14f, kickDir * kickShoveForce);
        }

        public void ToggleGrab(bool holding)
        {
            if (!holding || IsKnockedDown)
            {
                grabbedTarget = null;
                return;
            }
            if (grabbedTarget == null)
                grabbedTarget = FindNearestTarget(0);
        }

        public void TriggerParry()
        {
            if (IsKnockedDown || parryTimer > 0f) return;
            parryTimer = parryWindow;
            if (riderAnimator != null) riderAnimator.SetTrigger("ParryDuck");
        }

        private StreetCombatSystem FindNearestTarget(int side)
        {
            Collider[] hits = Physics.OverlapSphere(transform.position, meleeRange);
            StreetCombatSystem best = null;
            float bestDist = float.MaxValue;

            foreach (var col in hits)
            {
                var other = col.GetComponentInParent<StreetCombatSystem>();
                if (other == null || other == this || other.IsKnockedDown) continue;

                Vector3 toOther = other.transform.position - transform.position;
                float lat = Vector3.Dot(toOther, transform.right);
                if (side != 0 && Mathf.Sign(lat) != side) continue;

                float d = toOther.sqrMagnitude;
                if (d < bestDist)
                {
                    bestDist = d;
                    best = other;
                }
            }
            return best;
        }

        private void ApplyHit(StreetCombatSystem target, float dmg, float lateralImpulse)
        {
            if (target.IsParrying)
            {
                // Target parried us & stole our weapon!
                target.currentWeapon = currentWeapon;
                currentWeapon = WeaponType.Fist;
                TakeDamage(25f, -transform.right * 8f);
                return;
            }

            target.TakeDamage(dmg, transform.right * lateralImpulse);

            if (chaseCam != null)
                chaseCam.TriggerShake(0.28f, 0.18f);

            StartCoroutine(HitstopRoutine(0.04f));
        }

        public void TakeDamage(float dmg, Vector3 impulse)
        {
            if (IsKnockedDown) return;
            CurrentHp -= dmg;

            if (TryGetComponent<Rigidbody>(out var rb))
                rb.AddForce(impulse, ForceMode.Impulse);

            if (bloodAndSparksFX != null)
                bloodAndSparksFX.Play();

            if (CurrentHp <= 0f)
                KnockDown(impulse);
        }

        public void KnockDown(Vector3 ejectForce)
        {
            if (IsKnockedDown) return;
            IsKnockedDown = true;
            grabbedTarget = null;
            SetRagdoll(true);

            foreach (var body in ragdollBodies)
                body.AddForce(ejectForce + Vector3.up * 6f, ForceMode.Impulse);

            StartCoroutine(RespawnRoutine());
        }

        private void SetRagdoll(bool active)
        {
            if (riderAnimator != null) riderAnimator.enabled = !active;
            if (ragdollColliders != null)
                foreach (var c in ragdollColliders) c.enabled = active;
            if (ragdollBodies != null)
                foreach (var b in ragdollBodies) b.isKinematic = !active;
        }

        private IEnumerator HitstopRoutine(float duration)
        {
            Time.timeScale = 0.08f;
            yield return new WaitForSecondsRealtime(duration);
            Time.timeScale = 1f;
        }

        private IEnumerator RespawnRoutine()
        {
            yield return new WaitForSeconds(2.5f);
            SetRagdoll(false);
            CurrentHp = maxHp;
            IsKnockedDown = false;
        }
    }
}
