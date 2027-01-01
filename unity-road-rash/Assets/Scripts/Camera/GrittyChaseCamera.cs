using UnityEngine;
using RoadRashUnity.Bike;

namespace RoadRashUnity.CameraSystem
{
    /// <summary>
    /// Camera bám sát đuôi xe kiểu Road Rash / Road Redemption:
    /// - Nghiêng nhẹ theo góc cua của xe
    /// - Mở rộng FOV khi bứt tốc Nitro
    /// - Rung va chạm + Hitstop khi đánh trúng đòn nặng
    /// </summary>
    public class GrittyChaseCamera : MonoBehaviour
    {
        public ArcadeBikeController targetBike;
        public Camera cam;

        [Header("Follow Offsets")]
        public Vector3 baseOffset = new Vector3(0f, 1.55f, -3.55f);
        public float followStiffness = 14f;
        public float lookAheadDist = 14f;

        [Header("Speed FOV & Tilt")]
        public float minFov = 66f;
        public float maxFov = 92f;
        public float leanFollowFactor = 0.22f;

        private float shakeTimer;
        private float shakeIntensity;

        public void TriggerShake(float intensity, float duration = 0.22f)
        {
            shakeIntensity = Mathf.Max(shakeIntensity, intensity);
            shakeTimer = Mathf.Max(shakeTimer, duration);
        }

        private void LateUpdate()
        {
            if (targetBike == null || cam == null) return;

            float speedRatio = targetBike.SpeedRatio;
            float targetFov = Mathf.Lerp(minFov, maxFov, speedRatio) + (targetBike.IsUsingNitro ? 6f : 0f);
            cam.fieldOfView = Mathf.Lerp(cam.fieldOfView, targetFov, Time.deltaTime * 6f);

            Vector3 desiredPos = targetBike.transform.TransformPoint(baseOffset);
            transform.position = Vector3.Lerp(transform.position, desiredPos, Time.deltaTime * followStiffness);

            if (shakeTimer > 0f)
            {
                shakeTimer -= Time.deltaTime;
                transform.position += Random.insideUnitSphere * shakeIntensity;
                shakeIntensity = Mathf.Lerp(shakeIntensity, 0f, Time.deltaTime * 10f);
            }

            Vector3 lookTarget = targetBike.transform.position + targetBike.transform.forward * lookAheadDist + Vector3.up * 1.0f;
            Quaternion lookRot = Quaternion.LookRotation(lookTarget - transform.position, Vector3.up);
            float bikeRoll = targetBike.bikeVisualPivot != null ? targetBike.bikeVisualPivot.localEulerAngles.z : 0f;
            if (bikeRoll > 180f) bikeRoll -= 360f;

            Vector3 euler = lookRot.eulerAngles;
            euler.z = -bikeRoll * leanFollowFactor;
            transform.rotation = Quaternion.Euler(euler);
        }
    }
}
