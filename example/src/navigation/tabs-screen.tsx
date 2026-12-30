import { Button, Tab, Tabs, TabsList, TabsPanel, Text } from '@lurtia/lurt-native';
import { Bell, Inbox } from 'lucide-react-native';
import { useState } from 'react';

import { Demo, Screen } from './screen';

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August'];

export function TabsScreen({ onBack }: { onBack: () => void }) {
  const [files, setFiles] = useState(2);
  return (
    <Screen title="Tabs" onBack={onBack}>
      {(['underline', 'pill'] as const).map((variant) => (
        <Demo key={variant} title={variant}>
          <Tabs variant={variant}>
            <TabsList aria-label="Project">
              <Tab value="overview">Overview</Tab>
              <Tab value="activity">Activity</Tab>
              <Tab value="settings">Settings</Tab>
              <Tab value="billing" disabled>
                Billing
              </Tab>
            </TabsList>
            <TabsPanel value="overview">
              <Text size="md">Twelve tasks are open, three of them due this week.</Text>
            </TabsPanel>
            <TabsPanel value="activity" className="gap-2">
              <Text size="md">Anna closed two tasks.</Text>
              <Text size="md">Marek added a file.</Text>
              <Text size="md">Ola commented on the plan.</Text>
              <Text size="md">Jan joined the project.</Text>
            </TabsPanel>
            <TabsPanel value="settings">
              <Text size="md">Nothing to set up yet.</Text>
            </TabsPanel>
          </Tabs>
        </Demo>
      ))}
      <Demo title="Icons">
        <Tabs variant="pill">
          <TabsList aria-label="Mail">
            <Tab value="inbox">
              <Inbox />
              Inbox
            </Tab>
            <Tab value="alerts">
              <Bell />
              Alerts
            </Tab>
          </TabsList>
        </Tabs>
      </Demo>
      <Demo title="Long list">
        <Tabs>
          <TabsList aria-label="Months">
            {months.map((month) => (
              <Tab key={month} value={month}>
                {month}
              </Tab>
            ))}
          </TabsList>
        </Tabs>
      </Demo>
      <Demo title="Changing tabs">
        <Button onPress={() => setFiles((now) => (now === 2 ? 4 : 2))}>Add or remove tabs</Button>
        <Tabs>
          <TabsList aria-label="Files">
            {Array.from({ length: files }, (_, index) => (
              <Tab key={index} value={String(index)}>{`File ${index + 1}`}</Tab>
            ))}
          </TabsList>
        </Tabs>
      </Demo>
    </Screen>
  );
}
