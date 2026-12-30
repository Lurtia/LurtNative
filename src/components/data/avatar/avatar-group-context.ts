import { createContext } from 'react';

import type { AvatarSize } from './avatar-variants';

export const AvatarGroupContext = createContext<{ size: AvatarSize } | null>(null);
