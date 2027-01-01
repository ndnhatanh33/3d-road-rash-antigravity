using UnityEngine;

namespace RoadRashUnity.Bike
{
    /// <summary>
    /// Vật lý mô tô đường phố kiểu Road Rash / Road Redemption:
    /// - Raycast suspension 2 bánh (nhún thật khi qua gờ đường hoặc lề đất)
    /// - Nghiêng thân xe (Counter-steering lean) có độ trễ trọng lượng
    /// - Drift bánh sau (để lại vệt cháy lốp & khói) + Nitro Wheelie
    /// </summary>
    [RequireComponent(typeof(Rigidbody))]
    public class ArcadeBikeController : MonoBehaviour
    {
        [Header("Engine & Speed")]
        public float maxSpeed = 68f;          // ~245 km/h
        public float nitroSpeedMultiplier = 1.28f;
        public float acceleration = 26f;
        public float brakeForce = 42f;
        public float offRoadSpeedFactor = 0.68f;

        [Header("Steering & Lean")]
        public float turnTorque = 55f;
        public float maxLeanAngle = 42f;
        public float leanSpeed = 7.5f;
        public float driftGrip = 0.35f;
        public float normalGrip = 0.88f;

        [Header("Suspension")]
        public Transform frontWheel;
        public Transform rearWheel;
        public Transform bikeVisualPivot;
        public float suspensionRestDist = 0.45f;
        public float springStrength = 3200f;
        public float springDamper = 280f;

        [Header("Effects")]
        public ParticleSystem exhaustNitroFX;
        public ParticleSystem offRoadDustFX;
        public TrailRenderer rearSkidMark;

        public Rigidbody Rb { get; private set; }
        public float CurrentSpeed => Vector3.Dot(Rb.linearVelocity, transform.forward);
        public float SpeedRatio => Mathf.Clamp01(CurrentSpeed / maxSpeed);
        public bool IsDrifting { get; private set; }
        public bool IsOffRoad { get; private set; }
        public bool IsUsingNitro { get; private set; }

        private float steerInput;
        private float throttleInput;
        private bool brakeInput;
        private bool nitroInput;
        private float currentLean;
        private float currentPitch;

        private void Awake()
        {
            Rb = GetComponent<Rigidbody>();
            Rb.centerOfMass = new Vector3(0f, -0.35f, 0.1f);
            Rb.angularDamping = 4.5f;
        }

        public void SetInputs(float steer, float throttle, bool brake, bool nitro)
        {
            steerInput = Mathf.Clamp(steer, -1f, 1f);
            throttleInput = Mathf.Clamp01(throttle);
            brakeInput = brake;
            nitroInput = nitro;
        }

        private void FixedUpdate()
        {
            ApplySuspension();
            ApplyDriveAndSteering();
            UpdateVisuals();
        }

        private void ApplySuspension()
        {
            IsOffRoad = false;
            Vector3[] anchors = { transform.position + transform.forward * 0.75f, transform.position - transform.forward * 0.75f };
            foreach (var anchor in anchors)
            {
                if (Physics.Raycast(anchor + Vector3.up * 0.2f, Vector3.down, out RaycastHit hit, suspensionRestDist + 0.35f))
                {
                    float offset = suspensionRestDist - (hit.distance - 0.2f);
                    float vel = Vector3.Dot(Rb.GetPointVelocity(anchor), Vector3.up);
                    float force = (offset * springStrength) - (vel * springDamper);
                    Rb.AddForceAtPosition(Vector3.up * Mathf.Max(0f, force), anchor);

                    if (hit.collider.CompareTag("OffRoad"))
                        IsOffRoad = true;
                }
            }
        }

        private void ApplyDriveAndSteering()
        {
            IsUsingNitro = nitroInput && !brakeInput;
            IsDrifting = brakeInput && CurrentSpeed > 15f && Mathf.Abs(steerInput) > 0.2f;

            float topSpeed = maxSpeed * (IsUsingNitro ? nitroSpeedMultiplier : 1f) * (IsOffRoad ? offRoadSpeedFactor : 1f);

            if (brakeInput)
            {
                Rb.AddForce(-transform.forward * brakeForce, ForceMode.Acceleration);
            }
            else if (throttleInput > 0.05f && CurrentSpeed < topSpeed)
            {
                float accel = acceleration * (IsUsingNitro ? 1.85f : 1f) * throttleInput;
                Rb.AddForce(transform.forward * accel, ForceMode.Acceleration);
            }

            // Counter-steering yaw torque
            float speedFactor = Mathf.Clamp01(CurrentSpeed / 12f);
            float driftTurnBoost = IsDrifting ? 1.35f : 1f;
            Rb.AddTorque(Vector3.up * (steerInput * turnTorque * speedFactor * driftTurnBoost), ForceMode.Acceleration);

            // Lateral tire grip (lower grip during drift for rear-wheel slide)
            Vector3 lateralVel = transform.right * Vector3.Dot(Rb.linearVelocity, transform.right);
            float grip = IsDrifting ? driftGrip : normalGrip;
            Rb.AddForce(-lateralVel * (grip * 12f), ForceMode.Acceleration);

            // Off-road vibration
            if (IsOffRoad && CurrentSpeed > 8f)
            {
                Rb.AddForceAtPosition(Vector3.up * Random.Range(-18f, 22f), transform.position + transform.forward * 0.6f);
            }
        }

        private void UpdateVisuals()
        {
            float targetLean = -steerInput * maxLeanAngle * Mathf.Clamp01(CurrentSpeed / 18f);
            currentLean = Mathf.Lerp(currentLean, targetLean, Time.fixedDeltaTime * leanSpeed);

            float targetPitch = IsUsingNitro ? -9f : (brakeInput ? 6f : 0f);
            currentPitch = Mathf.Lerp(currentPitch, targetPitch, Time.fixedDeltaTime * 8f);

            if (bikeVisualPivot != null)
                bikeVisualPivot.localRotation = Quaternion.Euler(currentPitch, 0f, currentLean);

            float wheelSpin = CurrentSpeed * Time.fixedDeltaTime * 180f;
            if (frontWheel != null) frontWheel.Rotate(Vector3.right, wheelSpin, Space.Self);
            if (rearWheel != null) rearWheel.Rotate(Vector3.right, wheelSpin, Space.Self);

            if (exhaustNitroFX != null)
            {
                if (IsUsingNitro && !exhaustNitroFX.isPlaying) exhaustNitroFX.Play();
                else if (!IsUsingNitro && exhaustNitroFX.isPlaying) exhaustNitroFX.Stop();
            }

            if (offRoadDustFX != null)
            {
                if ((IsOffRoad || IsDrifting) && CurrentSpeed > 10f && !offRoadDustFX.isPlaying) offRoadDustFX.Play();
                else if ((!IsOffRoad && !IsDrifting || CurrentSpeed <= 10f) && offRoadDustFX.isPlaying) offRoadDustFX.Stop();
            }

            if (rearSkidMark != null)
                rearSkidMark.emitting = IsDrifting;
        }
    }
}
