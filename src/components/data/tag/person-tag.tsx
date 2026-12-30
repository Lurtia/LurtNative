import { Avatar, type AvatarColor } from '../avatar/avatar';
import { TagPill, type TagBaseProps } from './tag-pill';

export interface PersonTagProps extends TagBaseProps {
  /** The person's name, the text of the tag. */
  name: string;
  /** In the avatar. @default the first letters of the first and last word of `name` */
  initials?: string | undefined;
  /** The picture, shown over the initials once it has loaded. */
  src?: string | undefined;
  /** An avatar colour, so people in a list differ. The accent tint without it. */
  color?: AvatarColor | undefined;
}

export function initialsOf(name: string) {
  const words = name.split(/\s+/).filter(Boolean);
  const ends = words.length > 1 ? [words[0]!, words[words.length - 1]!] : words;
  return ends.map((word) => Array.from(word)[0]!.toLocaleUpperCase()).join('');
}

/** A removable tag for a person: their avatar and name. */
export function PersonTag({ name, initials, src, color, ...props }: PersonTagProps) {
  return (
    <TagPill
      {...props}
      size="lg"
      tone="neutral"
      className={`ps-1 ${props.className ?? ''}`}
      leading={() => (
        <Avatar
          size="sm"
          alt=""
          aria-hidden
          initials={initials ?? initialsOf(name)}
          src={src}
          color={color}
          className={color ? undefined : 'bg-accent-soft'}
        />
      )}
    >
      {name}
    </TagPill>
  );
}
