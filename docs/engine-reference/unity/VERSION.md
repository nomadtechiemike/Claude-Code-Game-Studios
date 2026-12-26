# Unity Engine — Version Reference

| Field | Value |
|-------|-------|
| **Engine Version** | Unity 6.7 LTS |
| **Installed at pin time** | NOT DETERMINED — `/setup-engine` §3 probes the installed editor and records the result here. |
| **Release Date** | December 9, 2026 (6000.7.0f1) |
| **Latest editor on the pinned line** | 6000.7.1f1 seen in use (release date not checked) |
| **Project Pinned** | 2026-12-26 (was 6.3 LTS, pinned 2026-02-13) |
| **Last Docs Verified** | 2026-12-26 (6.7 LTS status, WebGL2 default, 6.4 to 6.7 changes in `changes-6.4-to-6.7.md`); 2026-02-13 (rest of directory, which describes 2022 LTS to 6.3) |
| **LLM Knowledge Cutoff** | May 2025 |

## Knowledge Gap Warning

May 2025 is a floor for every model the studio runs on: a newer model may know more, but check this folder first.

The LLM's training data likely covers Unity up to ~2022 LTS (2022.3). The entire
Unity 6 release series (formerly Unity 2023 Tech Stream) introduced significant
changes that the model does NOT know about. Always cross-reference this directory
before suggesting Unity API calls.

## Installed-Version Gap Warning

The warning above is one-directional — it covers the **model** knowing less than
this pin. The reverse gap is real and `/setup-engine` §3 creates it deliberately
("pin the newer one and upgrade later"): this reference can sit **ahead of the
installed editor**, and an agent citing it correctly then emits APIs that do not
compile locally. **Check `Installed at pin time` above before trusting a
version-qualified claim** — `NOT DETERMINED` means the gap is unknown, not absent.

## Post-Cutoff Version Timeline

| Version | Release | Risk Level | Key Theme |
|---------|---------|------------|-----------|
| 6.2 | Aug 2025 | MEDIUM | Supported Update release: Unity AI (beta) in the Editor, Mesh LOD, World Space UI for UI Toolkit, Graph Toolkit, Android XR hand mesh |
| 6.3 LTS | Dec 2025 | HIGH | First LTS since 6.0 (two years of support): Platform Toolkit, Nintendo Switch 2 support, Android XR, desktop screen reader support, Shader Build Settings |

## Newer Releases After the Pin (6.4 to 6.7)

> **Updated 2026-12-26.** `changes-6.4-to-6.7.md` in this folder lists the compile
> errors, behavior changes and deprecations for 6.4 to 6.7, from Unity's own upgrade
> guides. Read it whenever the project's editor is newer than 6.3. The table below was
> last refreshed 2026-10-17 and the 6.7 row was updated 2026-12-26.
>
> **Is 6.7 an LTS?** Yes, per Unity's own announcement. The blog post "Unity 6.7 LTS Is
> Here" (https://unity.com/blog/unity-6.7-lts-is-now-available, dated Dec 9, 2026) says
> "As a Long-Term Support release, 6.7 comes with two years" of bug-fix patches and
> critical platform updates, with an extra year for Enterprise and Industry. That
> puts the end around December 2028, but no exact date was found on Unity's site.
> Unity's support page (https://unity.com/releases/unity-6/support), read 2026-12-26,
> still names 6.3 "Latest LTS release" and does not mention 6.7; it looks stale.
> The blog also says Unity 7 is due early 2027. The docs list a 7000.0 beta.

**The pin is Unity 6.7 LTS (moved from 6.3 LTS on 2026-12-26).** Most files in this
directory (`breaking-changes.md`, `deprecated-apis.md`, `current-best-practices.md`,
`PLUGINS.md`, `modules/`) were written for 2022 LTS to 6.3 and have NOT been rewritten
for 6.7. For a 6.7 project read them together with `changes-6.4-to-6.7.md`, which
records what changed in 6.4, 6.5, 6.6 and 6.7. Where the two disagree, the newer file
wins. Anything in neither is unconfirmed until checked against Unity's docs for 6.7.
On 2026-12-26 each file in `modules/`, `plugins/` and `PLUGINS.md` got a "6.7 check"
note under its title. It says what was confirmed against Unity's 6.7 pages (package
versions, NGO 3.x RPC changes, the URP Render Graph colour target, Built-In Render
Pipeline status), what could not be confirmed (the PhysX version, `NavMeshAgent`
on 6.7, Addressables 5.0 API changes) and what was not re-checked. The C# samples in
`modules/`, `plugins/` and the three top-level files were then compiled against editor
6000.7.1f1 (2026-12-26): 189 blocks, of which 151 compiled in some form. A block with
an undefined variable is only partly checked, because calls on that variable are not
validated. 8 blocks did not parse standalone. 27 blocks that use Netcode for
GameObjects or Addressables were compiled in a second pass, after installing NGO 3.3.0
and Addressables 5.0.0 into the scratch project (25 compiled, 2 do not parse standalone). Real errors found and fixed: `MultiAimConstraint.data.sourceObjects[0] = ...`
(CS1612), `[ServerRpc(RequireOwnership = ...)]` on NGO 3.x (CS0619, annotated), two missing `using` lines in Addressables samples, `PhysicsSystem` (not a type; `PhysicsSystemGroup`), and a `[GenerateSerializer]`
attribute that does not exist. The rest of the errors came from samples that omit their
`using` lines or refer to types defined in other blocks, or from the deliberate "old API"
examples.

That compile is now a script: `bash .claude/scripts/unity-sample-check.sh` (see its header; add
`--package com.unity.netcode.gameobjects@3.3.0 --package com.unity.addressables@5.0.0` to include
the samples that need those packages, which downloads them). Re-run it when these docs change or
the pinned editor moves. Run on the docs as they were before the fixes above, it finds the three
real errors; run on the current docs with those two packages, it reports no API errors.
The 6.4 to 6.6 releases were Supported Update releases that shipped after 6.3 LTS. Nothing else in this directory
covers their APIs, so treat any 6.4+ API as unconfirmed until checked against
Unity's docs for that release. 6.0 LTS support ended in October 2026.

| Version | Release | Status (2026-10-17) | Key Theme |
|---------|---------|---------------------|-----------|
| 6.4 | Mar 2026 | Reached end of life | ECS (Entities, Collections, Mathematics, Entities Graphics) ships as Core packages, Project Auditor built into the Editor, DirectStorage on Windows, `EntityId` replaces `InstanceID`, URP Compatibility Mode removed in favor of Render Graph |
| 6.5 | Jun 2026 | Reached end of life | Entity unification (`InstanceID` to `EntityId`), Editor Lifecycle API toward a CoreCLR Editor, 2D (custom lights and shadows, `RenderSprite` API, Physics Core 2D), on-tile post-processing for mobile, Built-In Render Pipeline deprecated |
| 6.6 | Sep 2026 | Supported until 6.7 ships | Final supported release of the Unity 6 family: Play Mode skips domain reloads by default for new projects, Content Directories, Build Analysis window, WebGPU as a production Web option |
| 6.7 | Dec 2026 | Released: editor 6000.7.0f1 on Dec 9, 2026; 6000.7.1f1 seen in use | Navigation rewrite (`NavWorld`), Netcode 7 / NGO 3, obsolete audio APIs removed, Surface Cache GI, 2D Physics Core components. See `changes-6.4-to-6.7.md` |

Dates and status, verified 2026-10-17: 6.4 (announced Mar 17, 2026; editor
6000.4.0f1 Mar 18) https://discussions.unity.com/t/unity-6-4-is-now-available/1713245
and https://docs.unity.com/en-us/engine/6000.6/manual/whats-new/unity64; 6.5
(Jun 15, 2026) https://discussions.unity.com/t/unity-6-5-is-now-available/1723176
and https://docs.unity.com/en-us/engine/6000.5/manual/whats-new/unity65; 6.6
(editor 6000.6.0f1 Aug 31, announced Sep 1, 2026, latest 6000.6.6f1 Oct 15)
https://discussions.unity.com/t/unity-6-6-is-now-available/1735357. The 6.4 and
6.5 threads carry the banner "This supported release has reached end of life"
(6.4 points to 6.5 or above, 6.5 to 6.6 or above); the 6.6 post says it is
supported "until the next release - in this case 6.7 - arrives" and that it
"brings you one step closer to the 6.7 LTS". Editor versions and release dates
come from Unity's release API
https://services.api.unity.com/unity/editor/release/v1/releases (6.3 LTS first
editor 6000.3.0f1 on Dec 3, 2025; latest 6000.3.26f1 on Oct 8, 2026). Upgrading
the pin moved to 6.7 LTS on 2026-12-26, after it shipped on Dec 9, 2026. Projects already on
6.3 LTS are supported until December 2027 and can stay on it.

## Unity 6 Releases Before the Cutoff

These two predate the May 2025 cutoff, so they are not post-cutoff. The Knowledge
Gap Warning above still applies to them: treat their APIs as unconfirmed until
checked against this directory.

| Version | Release | Risk Level | Key Theme |
|---------|---------|------------|-----------|
| 6.0 LTS | Oct 2024 | HIGH | Unity 6 launch: GPU Resident Drawer, Render Graph for URP, multiplayer workflows, mobile web, new Update release type |
| 6.1 | Apr 2025 | MEDIUM | First Supported Update release: URP Deferred+ path, Variable Rate Shading, Project Auditor, WebGPU for Unity Web, foldable/large-screen Android |

Release dates verified 2026-10-17 against Unity's announcements: 6.0
(Oct 17, 2024) https://unity.com/blog/introducing-unity-6-launch, 6.1
(Apr 24, 2025) https://unity.com/blog/unity-6-1-is-now-available, 6.2
(Aug 12, 2025) https://discussions.unity.com/t/6-2-is-now-available/1677060,
6.3 LTS (Dec 4, 2025) https://unity.com/blog/unity-6-3-lts-is-now-available.
Support windows: https://unity.com/releases/unity-6/support (6.0 LTS through
October 2026, 6.3 LTS until December 2027).

## Major Changes from 2022 LTS to Unity 6.3 LTS

### Breaking Changes
- **Entities/DOTS**: Major API overhaul in Entities 1.0+, complete redesign of ECS patterns
- **Input System**: Legacy Input Manager deprecated, new Input System is default
- **Rendering**: URP/HDRP significant upgrades, SRP Batcher improvements
- **Addressables**: Asset management workflow changes
- **Scripting**: C# 9 support, new API patterns

### New Features (Post-Cutoff)
- **DOTS**: Production-ready Entity Component System (Entities 1.3+)
- **Graphics**: Enhanced URP/HDRP pipelines, GPU Resident Drawer
- **Multiplayer**: Netcode for GameObjects improvements
- **UI Toolkit**: Production-ready for runtime UI (replaces UGUI for new projects)
- **Async Asset Loading**: Improved Addressables performance
- **Web**: WebGPU support

### Deprecated Systems
- **Legacy Input Manager**: Use new Input System package
- **Legacy Particle System**: Use Visual Effect Graph
- **UGUI**: Still supported, but UI Toolkit recommended for new projects
- **Old ECS (GameObjectEntity)**: Replaced by modern DOTS/Entities

## Verified Sources

- Official docs: https://docs.unity3d.com/6000.0/Documentation/Manual/index.html
- Unity 6 release: https://unity.com/releases/unity-6
- Unity 6.0 launch: https://unity.com/blog/introducing-unity-6-launch
- Unity 6.1 announcement: https://unity.com/blog/unity-6-1-is-now-available
- Unity 6.2 announcement: https://discussions.unity.com/t/6-2-is-now-available/1677060
- Unity 6.3 LTS announcement: https://unity.com/blog/unity-6-3-lts-is-now-available
- Migration guide: https://docs.unity3d.com/6000.0/Documentation/Manual/upgrade-guides.html
- Unity 6 support: https://unity.com/releases/unity-6/support
- Unity 6.4 announcement: https://discussions.unity.com/t/unity-6-4-is-now-available/1713245
- Unity 6.5 announcement: https://discussions.unity.com/t/unity-6-5-is-now-available/1723176
- Unity 6.6 announcement: https://discussions.unity.com/t/unity-6-6-is-now-available/1735357
- Upgrade guides and What's new, 6.4 to 6.7: see the Sources list in `changes-6.4-to-6.7.md`
- Editor vs Unity CLI (`Unity` vs `unity`) and the official agent plugin: see `unity-cli.md`
- Editor release API: https://services.api.unity.com/unity/editor/release/v1/releases
- C# API reference: https://docs.unity3d.com/6000.0/Documentation/ScriptReference/index.html
