# Dynasty chronicle

Open **Kingdoms → Dynasty** to see a captain, the day they won, their honours, the epilogue and the letter they wrote to the next realm. A victory also offers **Open dynasty chronicle**. In Ironhold, sign the peace terms before recording a negotiated surrender.

## Start a linked campaign

Choose a recorded ending and select **Carry to**. In the campaign setup, choose who receives the letter. This captain swaps places with the first knight of the local starting party. Their usual captain effect applies. Check the preview before committing to the new formation. A linked start defaults to Grand for a new realm and the map size remains adjustable.

The letter opens the prologue. A victory adds **Read the reply** after the closing dialogue. The Chronicle’s story shelf and the dynasty book can replay these scenes. Another ending sends another letter. Finishing Emberfen opens a new path into Ironhold.

| From | To | Letters from the completed realm |
| --- | --- | --- |
| Ironhold | Briarwatch | The empty chair, a folding stool, the warden’s seal or a charcoal map. An older surrender without terms sends the baker’s tally. |
| Briarwatch | Frosthaven | The wrong verse, a sliver of bronze or a lamp from Briar Hold |
| Frosthaven | Starfall | The shelter plans, the second lantern or a list of names |
| Starfall | Copperhall | A palace blossom, the fourth bench or the first paving stone |
| Copperhall | Emberfen | A copper cup, a silent hammer or the shift bell |
| Emberfen | Ironhold | A little bell, the new verse or a blackened tooth |

## What survives

The book reads existing local campaigns and their archived victories. For repeated wins with the same letter the active victory has priority, followed by the first matching archive. All earlier snapshots remain in Archives. An aggregate record alone cannot identify the original captain or route. An in-progress war stays in place until the player accepts the archive prompt.

A linked world stores three values under the optional `dynasty` key. The gift identifies the story, the sender identifies the winning captain and the recipient identifies the next starting captain. The snapshot reader checks that the letter belongs to the previous realm and the captain belongs to the destination’s starting party. Older snapshots omit this field. Imported victories can provide stories without granting a campaign record.

Every realm uses its own starting save. The letter grants no resources, inherited levels, equipment, recruits or permanent bonuses. Choose **Independent campaign** to use the usual setup, including the existing treaty reserve option in Grand Blackwood. Changing the letter never edits a completed campaign.

## Checks

- `tests/dynasty.test.ts` exercises all 20 letters and 80 combinations of ending and recipient. It compares the new world against a fresh copy, checks that the sender stays unchanged, and checks archives and damaged imports.
- `e2e/kingdom.spec.ts` covers the empty book, archived choices, linked starts, the archive prompt, signed peace terms, reloads, epilogue replies and navigation through all six paintings at 390 px.
- Check whether new players can find the chronicle after victory, recognise which outcome shaped the next prologue and explain why a linked start changes the formation. The phone checks use a desktop browser at a narrow viewport.
