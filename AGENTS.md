# Oathbound

- Open every working version in a visible browser for Jacek to play. Keep the same localhost origin (http://localhost:5180) so his IndexedDB save carries over. Reuse an existing preview tab when possible.
- Keep gameplay local, with no account, tracking or remote runtime dependencies.
- Preserve saved identifiers and migrate older saves when changing the schema.
- Keep combat independent of rendering. Run npm test and npm run build before pushing.
- Use original characters and assets. For any hero, enemy, portrait or Blender model change, follow [.agents/skills/oathbound-characters/SKILL.md](.agents/skills/oathbound-characters/SKILL.md).
- Track completed, in-progress and next work in ROADMAP.md. Run npm run progress to inspect it. Mark features done after verification and link their commits.
