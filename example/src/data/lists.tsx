import {
  Avatar,
  Button,
  List,
  ListItem,
  ListSection,
  SwipeableRow,
  Switch,
} from '@lurtia/lurt-native';
import { Archive, Bell, Globe, Mail, Plane, Shield, Trash2, Wifi } from 'lucide-react-native';
import { useState } from 'react';

import { Row } from './demo';

const themes = ['System', 'Light', 'Dark'];
const devices = ['Phone', 'Laptop', 'Tablet', 'Watch'];

export function Lists() {
  const [flight, setFlight] = useState(false);
  const [theme, setTheme] = useState(themes[0]!);
  const [count, setCount] = useState(2);

  return (
    <List>
      <ListSection>
        <ListItem
          title="Anna Kowalska"
          description="Account, billing and security"
          leading={<Avatar initials="AK" color="blue" />}
          onPress={() => {}}
        />
      </ListSection>
      <ListSection title="Settings" footer="Flight mode turns off every radio.">
        <ListItem
          title="Flight mode"
          leading={<Plane />}
          leadingColor="#ea7317"
          trailing={
            <Switch aria-label="Flight mode" checked={flight} onCheckedChange={setFlight} />
          }
        />
        <ListItem
          title="Wi-Fi"
          value={flight ? 'Off' : 'Studio'}
          leading={<Wifi />}
          leadingColor="#2563eb"
          onPress={() => {}}
        />
        <ListItem
          title="Notifications"
          leading={<Bell />}
          leadingColor="#dc2626"
          onPress={() => {}}
        />
        <ListItem
          title="Language"
          value="English"
          leading={<Globe />}
          leadingColor="#16a34a"
          onPress={() => {}}
        />
        <ListItem title="Privacy" leading={<Shield />} disabled onPress={() => {}} />
      </ListSection>
      <ListSection title="Theme">
        {themes.map((name) => (
          <ListItem
            key={name}
            title={name}
            selected={theme === name}
            onPress={() => setTheme(name)}
          />
        ))}
      </ListSection>
      <ListSection title="Devices">
        {devices.slice(0, count).map((name) => (
          <ListItem key={name} title={name} />
        ))}
      </ListSection>
      <Row>
        <Button variant="secondary" onPress={() => setCount(Math.min(devices.length, count + 1))}>
          Add
        </Button>
        <Button variant="secondary" onPress={() => setCount(Math.max(1, count - 1))}>
          Remove
        </Button>
      </Row>
      <ListSection>
        <ListItem title="Sign out" destructive onPress={() => {}} />
      </ListSection>
    </List>
  );
}

const inbox = [
  { id: 'anna', from: 'Anna Kowalska', subject: 'Plans for the next release' },
  { id: 'marek', from: 'Marek Nowak', subject: 'Invoice for March' },
  { id: 'ola', from: 'Ola Wiśniewska', subject: 'Photos from the offsite' },
  { id: 'jan', from: 'Jan Zieliński', subject: 'Can we move our call?' },
];

export function SwipeableRows() {
  const [mail, setMail] = useState(inbox);
  const [read, setRead] = useState<string[]>([]);
  const remove = (id: string) => setMail((all) => all.filter((each) => each.id !== id));

  return (
    <List>
      <ListSection title="Inbox" footer="Swipe a row to either side.">
        {mail.map(({ id, from, subject }) => (
          <SwipeableRow
            key={id}
            leadingActions={[
              {
                label: read.includes(id) ? 'Unread' : 'Read',
                icon: <Mail />,
                tone: 'accent',
                onPress: () =>
                  setRead((all) =>
                    all.includes(id) ? all.filter((each) => each !== id) : [...all, id],
                  ),
              },
            ]}
            trailingActions={[
              { label: 'Delete', icon: <Trash2 />, destructive: true, onPress: () => remove(id) },
              { label: 'Archive', icon: <Archive />, onPress: () => remove(id) },
            ]}
          >
            <ListItem
              title={from}
              description={subject}
              value={read.includes(id) ? 'Read' : 'New'}
              leading={
                <Avatar
                  initials={from
                    .split(' ')
                    .map((part) => part[0])
                    .join('')}
                />
              }
              onPress={() => {}}
            />
          </SwipeableRow>
        ))}
      </ListSection>
      <Row>
        <Button variant="secondary" onPress={() => setMail(inbox)}>
          Restore
        </Button>
      </Row>
    </List>
  );
}
