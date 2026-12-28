import type { EgoNarrationCatalog } from '../../ego/dialogue/narration';

/** The choices lead to different lines, not different judgments. Keep each beat short enough for the speaking face. */
export const EN_EGO: EgoNarrationCatalog = {
  title: 'The Illusion of Separation',
  progress: '{n} / {total}',
  continue: 'Into the light',
  closing: 'Nothing here needed to be broken. I can let go now. The light is the same on either side of the dream.',
  beats: [
    ['You have come a long way to stand this close. I thought the spikes would keep you away.', 'What will you do with this moment?', 'Stand here.', 'Here is enough.', 'Look around.', 'There is room to look.'],
    ['A journey begins before you can see where it leads.', 'What makes the first step possible?', 'Somewhere to put my foot.', 'Something solid.', 'A gap to go through.', 'Something open.'],
    ['In the Roots, the path could lead up or down.', 'What does a crossroads teach you?', 'I can change direction.', 'The direction is not written.', 'I can stop to look.', 'The crossroads is a place, too.'],
    ['A guardian marks a threshold.', 'How is a threshold different from a wall?', 'You can cross it.', 'It has a beyond.', 'Someone keeps the way.', 'The meeting is part of the journey.'],
    ['A guardian marks a threshold.', 'How is a threshold different from a wall?', 'You can cross it.', 'It has a beyond.', 'Someone keeps the way.', 'The meeting is part of the journey.'],
    ['When the deep rooms closed behind you, the way ahead was still there, even out of sight.', 'Where will you put your attention?', 'On what comes next.', 'The next move is still yours.', 'On how far I came.', 'You can see the distance without going back.'],
    ['You reached the Shadow and it did not have to stay your enemy.', 'Which part of that will you keep?', 'I stopped pushing.', 'The room did not close when you stopped.', 'I got close enough.', 'Closeness showed something distance did not.'],
    ['There was ice above and fire below. You found ground between them.', 'Where would you look now?', 'Up, toward the ice.', 'There is light in the ice, too.', 'Along the ground.', 'The ground can be a thread through both.'],
    ['I wanted you to stay asleep. Each spike told me it was the last thing keeping me safe.', 'What do you see between them?', 'Something that moves.', 'You can look at it without making it stop.', 'An empty space.', 'Even a small space can be enough.'],
    ['I thought there had to be a wall between us for either of us to be here. I cannot find it now.', 'How will you meet what comes next?', 'With my eyes open.', 'Then watch where the light comes from.', 'One breath at a time.', 'There is no need to race the light.'],
  ],
  milestones: {
    'first-ascent': ['You saw the Roots from the other side when you climbed to the surface.', 'What changes when you look from above?', 'The size of what I left.', 'Distance changes the scale.', 'What I can see around me.', 'An edge can open onto a landscape.'],
    'boss-allied': ['Halfway down, a guardian came to your side.', 'When is it no longer an obstacle?', 'When it changes sides.', 'That changes the encounter.', 'When I see it differently.', 'The same figure can look different.'],
    'first-passage': ['You found a way through.', 'Which stays with you?', 'The doorway.', 'A first opening.', 'What lay beyond it.', 'The first thing you could not see.'],
    'projection-allied': ['A projection came to your side.', 'What stands out?', 'That it turned.', 'The room changed when it turned.', 'That I could turn.', 'Your next move did not have to be your first.'],
    'projection-released': ['You released a projection.', 'What catches your eye?', 'The empty space.', 'There is more room than there was.', 'What remained.', 'Some things are easier to see once the room is quiet.'],
    'first-brew': ['You brewed a potion in an alembic.', 'Which kind of change do you notice?', 'The quiet kind.', 'It can still change what happens next.', 'The sudden kind.', 'Sometimes a moment shows what has been changing all along.'],
    'pact': ['You made a pact with a presence.', 'Where would you stop?', 'By the next door.', 'You can wait on either side of a threshold.', 'In a familiar corner.', 'A familiar place can be seen with new eyes.'],
    'meditation': ['You completed a meditation.', 'Where would you stop?', 'By the next door.', 'You can wait on either side of a threshold.', 'In a familiar corner.', 'A familiar place can be seen with new eyes.'],
    'secret-place': ['You found a secret place.', 'Which would you look for first?', 'The edges.', 'The edges can show what the middle hides.', 'The next step.', 'The next step does not need the whole map.'],
    'shadow-allied': ['The Shadow came to your side.', 'Which part of that will you keep?', 'I stopped pushing.', 'The room did not close when you stopped.', 'I got close enough.', 'Closeness showed something distance did not.'],
    'origin': ['You reached the far end of the cave.', 'What will you do now?', 'Stay close.', 'Then I do not have to fill this space alone.', 'Give it a moment.', 'Then the moment can belong to both of us.'],
  },
  counts: {
    earlyRooms: ['Sealed rooms you cleared near the beginning: {n}.', 'How do you remember the start?', 'One step at a time.', 'A step is enough to begin.', 'All that space.', 'There was space before you knew what to do with it.'],
    projectionsBefriended: ['Projections that came to your side: {n}.', 'What stands out?', 'That it turned.', 'The room changed when it turned.', 'That I could turn.', 'Your next move did not have to be your first.'],
    potionsBrewed: ['Potions you brewed: {n}.', 'Which kind of change do you notice?', 'The quiet kind.', 'It can still change what happens next.', 'The sudden kind.', 'Sometimes a moment shows what has been changing all along.'],
    bossAllies: ['Guardians that came to your side: {n}.', 'What would you remember about them?', 'Their strength.', 'It does not have to stand against you.', 'The turn they made.', 'Even strength can turn.'],
    lateRooms: ['Sealed rooms you cleared in the deep: {n}.', 'Where will you put your attention?', 'On what comes next.', 'The next move is still yours.', 'On how far I came.', 'You can see the distance without going back.'],
    caveSteps: ['Distance you crossed in the cave: {n} blocks.', 'Where would you look now?', 'Up, toward the ice.', 'There is light in the ice, too.', 'Along the ground.', 'The ground can be a thread through both.'],
  },
};
