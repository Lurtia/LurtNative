import type { Meta, StoryObj } from '@storybook/react-native';
import { Bell, Bluetooth, Moon, Plane, Wifi } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { Switch } from '../../forms/switch';
import { Avatar } from '../avatar';
import { List, ListItem, ListSection } from './list';

function Settings() {
  const [airplane, setAirplane] = useState(false);
  const [appearance, setAppearance] = useState('system');
  return (
    <List>
      <ListSection>
        <ListItem
          key="me"
          leading={<Avatar size="lg" color="violet" initials="AK" />}
          title="Anna Kowalska"
          description="Account, storage and more"
          onPress={() => {}}
        />
      </ListSection>
      <ListSection footer="Airplane mode turns the radios off.">
        <ListItem
          key="airplane"
          leading={<Plane />}
          leadingColor="#d9731f"
          title="Airplane mode"
          trailing={
            <Switch
              size="md"
              aria-label="Airplane mode"
              checked={airplane}
              onCheckedChange={setAirplane}
            />
          }
        />
        <ListItem
          key="wifi"
          leading={<Wifi />}
          leadingColor="#2f52d6"
          title="Wi-Fi"
          value={airplane ? 'Off' : 'Home'}
          onPress={() => {}}
        />
        <ListItem
          key="bluetooth"
          leading={<Bluetooth />}
          leadingColor="#2f52d6"
          title="Bluetooth"
          value={airplane ? 'Off' : 'On'}
          onPress={() => {}}
        />
      </ListSection>
      <ListSection title="Appearance">
        {['system', 'light', 'dark'].map((theme) => (
          <ListItem
            key={theme}
            title={theme[0]!.toUpperCase() + theme.slice(1)}
            selected={appearance === theme}
            onPress={() => setAppearance(theme)}
          />
        ))}
      </ListSection>
      <ListSection>
        <ListItem key="notifications" leading={<Bell />} title="Notifications" onPress={() => {}} />
        <ListItem key="focus" leading={<Moon />} title="Focus" disabled onPress={() => {}} />
        <ListItem key="out" title="Sign out" destructive onPress={() => {}} chevron={false} />
      </ListSection>
    </List>
  );
}

const meta = {
  title: 'Data/ListItem',
  component: ListItem,
  args: { title: 'Wi-Fi', value: 'Home', description: '' },
  render: (args) => (
    <ListSection>
      <ListItem key="one" {...args} />
    </ListSection>
  ),
} satisfies Meta<typeof ListItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const SettingsScreen: Story = { render: () => <Settings /> };

function Changing() {
  const [rows, setRows] = useState([1, 2, 3]);
  return (
    <View className="gap-4">
      <ListSection title="Devices">
        {rows.map((row) => (
          <ListItem
            key={row}
            title={`Device ${row}`}
            onPress={() => setRows(rows.filter((each) => each !== row))}
            chevron={false}
          />
        ))}
      </ListSection>
      <Button variant="secondary" onPress={() => setRows([...rows, Math.max(0, ...rows) + 1])}>
        Add
      </Button>
    </View>
  );
}

export const AddAndRemove: Story = { render: () => <Changing /> };
