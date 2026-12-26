# Unity 6.3 LTS — Breaking Changes

**Last verified:** 2026-02-13

> **The pin is 6.7 LTS.** This file covers 2022 LTS to 6.3 and has not been rewritten for 6.7. Also read `changes-6.4-to-6.7.md` in this folder for 6.4 to 6.7, which wins where they differ.

This document tracks breaking API changes and behavioral differences between Unity 2022 LTS
(likely in model training) and Unity 6.3 LTS (current version). Organized by risk level.

## HIGH RISK — Will Break Existing Code

### Entities/DOTS API Complete Overhaul
**Versions:** Entities 1.0+ (Unity 6.0+)

```csharp
// ❌ OLD (pre-Unity 6, GameObjectEntity pattern)
public class HealthComponent : ComponentData {
    public float Value;
}

// ✅ NEW (Unity 6+, IComponentData)
public struct HealthComponent : IComponentData {
    public float Value;
}

// ❌ OLD: ComponentSystem
public class DamageSystem : ComponentSystem { }

// ✅ NEW: ISystem (unmanaged, Burst-compatible)
public partial struct DamageSystem : ISystem {
    public void OnCreate(ref SystemState state) { }
    public void OnUpdate(ref SystemState state) { }
}
```

**Migration:** Follow Unity's ECS migration guide. Major architectural changes required.

---

### Input System — Legacy Input Deprecated
**Versions:** Unity 6.0+

```csharp
// ❌ OLD: Input class (deprecated)
if (Input.GetKeyDown(KeyCode.Space)) { }

// ✅ NEW: Input System package
using UnityEngine.InputSystem;
if (Keyboard.current.spaceKey.wasPressedThisFrame) { }
```

**Migration:** Install Input System package, replace all `Input.*` calls with new API.

---

### URP/HDRP Renderer Feature API Changes
**Versions:** Unity 6.0+

```csharp
// ❌ OLD: ScriptableRenderPass.Execute signature
public override void Execute(ScriptableRenderContext context, ref RenderingData data)

// ✅ NEW: Uses RenderGraph API
public override void RecordRenderGraph(RenderGraph renderGraph, ContextContainer frameData)
```

**Migration:** Update custom render passes to use RenderGraph API.

---

## MEDIUM RISK — Behavioral Changes

### Addressables — Handling Load Failures
**Status: the earlier claim here was NOT confirmed.** This section used to say that
from Unity 6.2 a failed load throws instead of returning null, and that `TryLoad`
variants exist. On 2026-12-26 the Addressables 2.7.6 manual and changelog were
read and mention neither a throw-by-default change nor any `TryLoad` API (the 6.2
upgrade guide page could not be fetched, so that source is unchecked). Do not rely
on the old claim.

What the docs do say: release the handle even when the operation fails.
Check the handle's status rather than assuming a result.

```csharp
var handle = Addressables.LoadAssetAsync<Sprite>("key");
await handle.Task;
if (handle.Status == AsyncOperationStatus.Succeeded) {
    var sprite = handle.Result;
} else {
    Debug.LogError($"Failed to load: {handle.OperationException}");
}
// Release the handle when finished with it, also after a failure.
```

Pattern written from general Addressables usage, not run here. Confirm against the
package version your project uses.

---

### Physics — Default Solver Iterations Changed
**Versions:** Unity 6.0+

Default solver iterations increased for better stability.
Check `Physics.defaultSolverIterations` if you rely on old behavior.

---

## LOW RISK — Deprecations (Still Functional)

### UGUI (Legacy UI)
**Status:** Deprecated but supported
**Replacement:** UI Toolkit

UGUI still works but UI Toolkit is recommended for new projects.

---

### Legacy Particle System
**Status:** Deprecated
**Replacement:** Visual Effect Graph (VFX Graph)

---

### Old Animation System
**Status:** Deprecated
**Replacement:** Animator Controller (Mecanim)

---

## Platform-Specific Breaking Changes

### WebGL
- **Unity 6.x**: WebGL2 is the default Web graphics API. WebGPU is opt-in (disable Auto Graphics API, add WebGPU to the list; the first API listed is the project default). Unity's 6.3 docs label WebGPU experimental and not recommended for production; the 6.7 comparison page drops that label. Checked 2026-12-26 against the 6.3 and 6.7 pages; 6.0 not checked.
- Only if you opt in to WebGPU, update shaders for it

### Android
- **Unity 6.0+**: Minimum API level raised to 24 (Android 7.0)

### iOS
- **Unity 6.0+**: Minimum deployment target raised to iOS 13

---

## Migration Checklist

When upgrading from 2022 LTS to Unity 6.3 LTS:

- [ ] Audit all DOTS/ECS code (complete rewrite likely needed)
- [ ] Replace `Input` class with Input System package
- [ ] Update custom render passes to RenderGraph API
- [ ] Check `handle.Status` on Addressables loads and release handles after failures
- [ ] Test physics behavior (solver iterations changed)
- [ ] Consider migrating UGUI to UI Toolkit for new UI
- [ ] If you opt in to WebGPU, update WebGL shaders for it
- [ ] Verify minimum platform versions (Android/iOS)

---

**Sources:**
- https://docs.unity3d.com/6000.0/Documentation/Manual/upgrade-guides.html
- https://docs.unity3d.com/Packages/com.unity.entities@1.3/manual/upgrade-guide.html
