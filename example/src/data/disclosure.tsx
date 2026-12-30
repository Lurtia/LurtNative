import {
  Accordion,
  AccordionItem,
  Button,
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
  Text,
} from '@lurtia/lurt-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Demo, Row } from './demo';

const questions = [
  [
    'billing',
    'How is it billed?',
    'Monthly or yearly, per member. You can change the plan at any time and the difference is counted to the day.',
  ],
  ['cancel', 'Can I cancel?', 'Yes, from the settings. Your data stays for 30 days.'],
  ['export', 'Can I export my data?', 'As CSV or JSON, whenever you like.'],
] as const;

export function Accordions() {
  const [count, setCount] = useState(3);
  const items = questions.slice(0, count).map(([value, title, answer]) => (
    <AccordionItem key={value} value={value} title={title}>
      {answer}
    </AccordionItem>
  ));
  return (
    <>
      <Accordion defaultValue={['billing']}>{items}</Accordion>
      <Accordion variant="plain">{items}</Accordion>
      <Row>
        <Button variant="secondary" onPress={() => setCount(Math.min(3, count + 1))}>
          Add
        </Button>
        <Button variant="secondary" onPress={() => setCount(Math.max(1, count - 1))}>
          Remove
        </Button>
      </Row>
    </>
  );
}

export function Collapsibles() {
  const [lines, setLines] = useState(1);
  const text = 'The content opens under its header, and what is below moves down with it.';
  return (
    <>
      <Collapsible variant="card" title="Card">
        {text}
      </Collapsible>
      <Collapsible variant="tile" title="Tile">
        {text}
      </Collapsible>
      <Demo title="Collapsible">
        <Collapsible title="Inline">{text}</Collapsible>
        <Collapsible className="gap-2">
          <CollapsibleTrigger variant="row">Advanced settings</CollapsibleTrigger>
          <CollapsiblePanel>
            <View className="gap-2">
              {Array.from({ length: lines }, (_, line) => (
                <Text key={line} size="md" tone="muted">
                  Setting {line + 1}
                </Text>
              ))}
              <Row>
                <Button size="md" variant="secondary" onPress={() => setLines(lines + 1)}>
                  More
                </Button>
                <Button size="md" variant="ghost" onPress={() => setLines(Math.max(1, lines - 1))}>
                  Less
                </Button>
              </Row>
            </View>
          </CollapsiblePanel>
        </Collapsible>
        <Collapsible className="gap-2">
          <CollapsibleTrigger>Show more</CollapsibleTrigger>
          <CollapsiblePanel>{text}</CollapsiblePanel>
        </Collapsible>
      </Demo>
    </>
  );
}
