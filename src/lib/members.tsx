import { Children, isValidElement, type ReactNode } from 'react';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { AnimatedView } from './animated';
import { fade, layout } from './motion';

const motion = fade('quick', 'fast');

/**
 * The members of a group, each in its own box, so that one that comes or goes
 * fades and the rest move over. The first ones are just there.
 */
export function Members({
  children,
  wrap,
}: {
  children: ReactNode;
  /** What goes around a member, such as what tells it its place. */
  wrap?: (member: ReactNode, index: number, count: number) => ReactNode;
}) {
  const members = Children.toArray(children);
  return (
    <LayoutAnimationConfig skipEntering>
      {members.map((member, index) => (
        <AnimatedView
          key={isValidElement(member) ? member.key : index}
          entering={motion.entering}
          exiting={motion.exiting}
          layout={layout('quick')}
        >
          {wrap ? wrap(member, index, members.length) : member}
        </AnimatedView>
      ))}
    </LayoutAnimationConfig>
  );
}
