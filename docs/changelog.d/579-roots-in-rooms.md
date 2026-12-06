### #579 — The tree's roots reach floor 5 and break into the rooms

- **Changed (src/world/floor.ts)**: The giant tree's roots are many more and reach floor 5: dense on floors 1 to 3, fewer on floors 4 and 5. On floors 1 to 5 they now grow through normal rooms as obstacles you walk round or dig through, never blocking a doorway, the centre, what lies on the floor or more than half a room, and never cutting off part of a room.

#### Deployment notes

Generation version 50 invalidates in-progress runs created by older generator versions. Permanent progress is retained.
