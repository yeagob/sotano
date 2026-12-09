### #666 — Ice guards chase through spires and announce distinct strikes

- **Fight the ice wardens (src/entities/ice-giants.ts)**: wardens chase farther from their posts and stop where they lose you. They break untouched ice spires in their way but leave the castle and rebuilt ice obstacles intact. Their legs take half as much excavation, and a deep enough pit can topple an intact giant.
- **Read the next attack (src/render/ice-giants-view.ts)**: look for a foot above a solid circle or a maul winding back above a broken ring. Each has a different warning sound. The eye sweep declares one line and never retargets; contact freezes you and rims the screen with frost.

Issue: https://github.com/yeagob/sotano/issues/666

#### Deployment notes

No deployment action required. Existing runs, terrain generations, warden identities and lost blocks are preserved. Previously saved leg wounds above the new load limit become a fully cracked but intact support cube.
