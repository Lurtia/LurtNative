import type { Meta, StoryObj } from '@storybook/react-native';
import { Bell, Camera, Folder, House, Plus, User } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import {
  BottomNavigation,
  BottomNavigationAction,
  BottomNavigationItem,
  type BottomNavigationProps,
  type BottomNavigationShape,
  type BottomNavigationVariant,
} from './bottom-navigation';

function Bar(props: Omit<BottomNavigationProps, 'children'>) {
  return (
    <BottomNavigation defaultValue="Home" {...props}>
      <BottomNavigationItem key="home" icon={<House />}>
        Home
      </BottomNavigationItem>
      <BottomNavigationItem key="projects" icon={<Folder />}>
        Projects
      </BottomNavigationItem>
      <BottomNavigationItem key="alerts" icon={<Bell />}>
        Alerts
      </BottomNavigationItem>
      <BottomNavigationItem key="profile" icon={<User />}>
        Profile
      </BottomNavigationItem>
    </BottomNavigation>
  );
}

const meta = {
  title: 'Navigation/BottomNavigation',
  component: BottomNavigation,
  args: {
    variant: 'tiles' as BottomNavigationVariant,
    shape: 'rounded' as BottomNavigationShape,
    children: null,
  },
  argTypes: {
    variant: { control: 'inline-radio', options: ['tiles', 'dock', 'line'] },
    shape: { control: 'inline-radio', options: ['rounded', 'full'] },
  },
  render: ({ variant, shape }) => <Bar variant={variant} shape={shape} />,
} satisfies Meta<typeof BottomNavigation>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Examples: Story = {
  render: () => (
    <View className="gap-6">
      <Bar />
      <Bar shape="full" />
      <Bar variant="dock" />
      <Bar variant="line" />
    </View>
  ),
};

function Changing() {
  const [more, setMore] = useState(true);
  const [action, setAction] = useState(true);
  const [page, setPage] = useState('Home');
  return (
    <View className="gap-6">
      <Button onPress={() => setMore((now) => !now)}>Add or remove a destination</Button>
      <Button onPress={() => setAction((now) => !now)}>Add or remove the action</Button>
      <BottomNavigation
        value={page}
        onValueChange={setPage}
        action={
          action ? (
            <BottomNavigationAction aria-label={page === 'Home' ? 'New task' : 'Take a photo'}>
              {page === 'Home' ? <Plus /> : <Camera />}
            </BottomNavigationAction>
          ) : null
        }
      >
        <BottomNavigationItem key="home" icon={<House />}>
          Home
        </BottomNavigationItem>
        <BottomNavigationItem key="projects" icon={<Folder />}>
          Projects
        </BottomNavigationItem>
        {more ? (
          <BottomNavigationItem key="alerts" icon={<Bell />}>
            Alerts
          </BottomNavigationItem>
        ) : null}
      </BottomNavigation>
    </View>
  );
}

export const ItemsComingAndGoing: Story = { render: () => <Changing /> };
