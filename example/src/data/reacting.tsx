import { Reactions, type Reaction } from '@lurtia/lurt-native';

import { Demo } from './demo';

const some: Reaction[] = [
  { emoji: '👍', count: 3, reacted: true, users: ['Ada', 'Grace', 'You'] },
  { emoji: '🎉', count: 1, users: ['Alan'] },
  { emoji: '👀', count: 9, users: ['Ada', 'Grace', 'Alan'] },
];

export function ReactionsDemo() {
  return (
    <>
      <Demo title="Reactions">
        <Reactions defaultValue={some} />
      </Demo>
      <Demo title="Read-only">
        <Reactions defaultValue={some} readOnly />
      </Demo>
      <Demo title="Disabled">
        <Reactions defaultValue={some} disabled />
      </Demo>
    </>
  );
}
