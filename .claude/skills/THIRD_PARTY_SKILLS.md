# Vendored skills

Third-party Claude Code skills copied into this repo so every session loads them.
Each folder keeps its upstream LICENSE. Reviewed before vendoring: SKILL.md instructions
read, bundled scripts checked for network and process calls (only local preview servers,
headless-browser screenshots and, for the supply-chain auditor, public advisory lookups).

| Folder | Upstream | Commit | License |
|---|---|---|---|
| frontend-design, algorithmic-art, webapp-testing | github.com/anthropics/skills | e4bb5d9 | Apache-2.0 |
| ui-ux-pro-max (tests removed) | github.com/nextlevelbuilder/ui-ux-pro-max-skill | 968fb31 | MIT |
| anim-game-designer, anim-motion-designer, anim-web-motion-design | github.com/dylantarre/animation-principles | 8359713 | MIT |
| react-three-fiber, threejs-webgl, pixijs-2d | github.com/freshtechbro/claudedesignskills | 1da73fe | MIT |
| owasp-security | github.com/agamm/claude-code-owasp | 1ae29cb | MIT |
| tob-differential-review, tob-sharp-edges, tob-supply-chain-risk-auditor | github.com/trailofbits/skills | 149d7b2 | CC BY-SA 4.0 (Trail of Bits) |

Not vendored: leonxlnx/taste-skill (40 MB of stock assets aimed at marketing websites),
Trail of Bits insecure-defaults (a slash command, not a skill; owasp-security covers it).

To update, re-clone upstream, re-review the diff, and replace the folder.
