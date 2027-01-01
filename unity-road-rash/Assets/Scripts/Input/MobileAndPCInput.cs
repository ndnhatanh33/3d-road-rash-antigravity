using UnityEngine;
using RoadRashUnity.Bike;
using RoadRashUnity.Combat;

namespace RoadRashUnity.InputSystemBridge
{
    /// <summary>
    /// Điều khiển thống nhất cho Mobile (Touch + Auto-Gas) và PC (Keyboard).
    /// Gắn vào Player Bike cùng với ArcadeBikeController & StreetCombatSystem.
    /// </summary>
    [RequireComponent(typeof(ArcadeBikeController), typeof(StreetCombatSystem))]
    public class MobileAndPCInput : MonoBehaviour
    {
        public bool autoAccelerate = true;

        private ArcadeBikeController bike;
        private StreetCombatSystem combat;

        // Hooked from Mobile UI Buttons / Touch Slider
        private float touchSteer;
        private bool touchBrake;
        private bool touchNitro;

        private void Awake()
        {
            bike = GetComponent<ArcadeBikeController>();
            combat = GetComponent<StreetCombatSystem>();
        }

        public void SetTouchSteer(float val) => touchSteer = Mathf.Clamp(val, -1f, 1f);
        public void SetTouchBrake(bool pressed) => touchBrake = pressed;
        public void SetTouchNitro(bool pressed) => touchNitro = pressed;
        public void OnTouchAttack() => combat.TriggerMelee(0);
        public void OnTouchKick() => combat.TriggerKick(0);
        public void OnTouchParry() => combat.TriggerParry();
        public void OnTouchGrab(bool holding) => combat.ToggleGrab(holding);

        private void Update()
        {
            float kbSteer = Input.GetAxis("Horizontal");
            float steer = Mathf.Abs(touchSteer) > 0.05f ? touchSteer : kbSteer;

            float throttle = autoAccelerate ? 1f : Mathf.Clamp01(Input.GetAxis("Vertical"));
            bool brake = touchBrake || Input.GetKey(KeyCode.S) || Input.GetKey(KeyCode.DownArrow);
            bool nitro = touchNitro || Input.GetKey(KeyCode.Space) || Input.GetKey(KeyCode.LeftShift);

            bike.SetInputs(steer, throttle, brake, nitro);

            if (Input.GetKeyDown(KeyCode.J) || Input.GetKeyDown(KeyCode.Z)) combat.TriggerMelee(-1);
            if (Input.GetKeyDown(KeyCode.L) || Input.GetKeyDown(KeyCode.X)) combat.TriggerMelee(1);
            if (Input.GetKeyDown(KeyCode.F)) combat.TriggerKick(0);
            if (Input.GetKeyDown(KeyCode.K) || Input.GetKeyDown(KeyCode.C)) combat.TriggerParry();
            if (Input.GetKeyDown(KeyCode.G)) combat.ToggleGrab(true);
            if (Input.GetKeyUp(KeyCode.G)) combat.ToggleGrab(false);
        }
    }
}
