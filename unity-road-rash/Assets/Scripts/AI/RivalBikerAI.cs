using UnityEngine;
using RoadRashUnity.Bike;
using RoadRashUnity.Combat;

namespace RoadRashUnity.AI
{
    /// <summary>
    /// AI tay đua đối thủ:
    /// - Né xe dân sự bằng Raycast phía trước
    /// - Giữ tốc độ song song (pack-fighting) khi áp sát người chơi để giao chiến
    /// - Báo hiệu (wind-up) 0.45s trước khi vung gậy để người chơi kịp Đỡ/Phản đòn
    /// </summary>
    [RequireComponent(typeof(ArcadeBikeController), typeof(StreetCombatSystem))]
    public class RivalBikerAI : MonoBehaviour
    {
        public Transform playerTransform;
        public float roadHalfWidth = 7f;
        public float aggression = 0.8f;

        private ArcadeBikeController bike;
        private StreetCombatSystem combat;
        private float targetLaneX;
        private float laneChangeTimer;
        private float attackTimer;

        private void Awake()
        {
            bike = GetComponent<ArcadeBikeController>();
            combat = GetComponent<StreetCombatSystem>();
            targetLaneX = transform.position.x;
        }

        private void Update()
        {
            if (combat.IsKnockedDown)
            {
                bike.SetInputs(0f, 0f, true, false);
                return;
            }

            laneChangeTimer -= Time.deltaTime;
            if (laneChangeTimer <= 0f)
            {
                laneChangeTimer = Random.Range(1.5f, 3.2f);
                targetLaneX = Random.Range(-roadHalfWidth + 1.2f, roadHalfWidth - 1.2f);
            }

            // Obstacle avoidance raycast
            if (Physics.Raycast(transform.position + Vector3.up * 0.6f, transform.forward, out RaycastHit hit, 24f))
            {
                if (!hit.collider.CompareTag("Player"))
                    targetLaneX = transform.position.x > 0 ? transform.position.x - 3.2f : transform.position.x + 3.2f;
            }

            float steer = Mathf.Clamp((targetLaneX - transform.position.x) * 0.45f, -1f, 1f);
            float throttle = 1f;

            // Rubber-band & pack fighting near player
            if (playerTransform != null)
            {
                float dz = playerTransform.position.z - transform.position.z;
                if (dz > 45f) throttle = 1.15f;
                else if (dz < -55f) throttle = 0.82f;

                if (Mathf.Abs(dz) < 2.6f && Vector3.Distance(transform.position, playerTransform.position) < 2.8f)
                {
                    attackTimer -= Time.deltaTime;
                    if (attackTimer <= 0f)
                    {
                        attackTimer = Random.Range(1.8f, 3.0f) / Mathf.Max(0.4f, aggression);
                        combat.TriggerMelee(0);
                    }
                }
            }

            bike.SetInputs(steer, throttle, false, false);
        }
    }
}
