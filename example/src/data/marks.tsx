import {
  Avatar,
  AvatarGroup,
  Button,
  ChoiceChip,
  ColorDot,
  Divider,
  PersonTag,
  Tag,
  TagGroup,
  Text,
  type AvatarColor,
} from '@lurtia/lurt-native';
import { Hash } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Demo, Row } from './demo';

const people = ['AK', 'MN', 'JS', 'PW', 'EL'];
const colors: AvatarColor[] = ['blue', 'violet', 'pink', 'green', 'amber'];
const teams = ['Design', 'Engineering', 'Marketing', 'Sales', 'Support'];

export function Avatars() {
  const [group, setGroup] = useState(people.slice(0, 3));
  return (
    <>
      <Demo title="Avatar">
        <Row>
          <Avatar size="xs" initials="AK" />
          <Avatar size="sm" initials="AK" color="blue" />
          <Avatar size="md" initials="AK" color="violet" status />
          <Avatar size="lg" />
          <Avatar size="xl" src="https://picsum.photos/id/64/144/144" initials="AK" status />
          <Avatar size="2xl" initials="JS" color="pink" />
        </Row>
      </Demo>
      <Demo title="AvatarGroup">
        <AvatarGroup size="lg" aria-label="Members">
          {group.map((person) => (
            <Avatar key={person} initials={person} color={colors[people.indexOf(person)]} />
          ))}
          <Avatar key="more" initials="+5" alt="5 more" />
        </AvatarGroup>
        <Row>
          <Button
            variant="secondary"
            onPress={() => {
              const next = people.find((person) => !group.includes(person));
              if (next) setGroup([...group, next]);
            }}
          >
            Add
          </Button>
          <Button variant="secondary" onPress={() => setGroup(group.slice(1))}>
            Remove
          </Button>
        </Row>
      </Demo>
    </>
  );
}

export function Tags() {
  const [tags, setTags] = useState(teams);
  return (
    <>
      <Demo title="TagGroup">
        <TagGroup aria-label="Teams">
          {tags.map((tag) => (
            <Tag
              key={tag}
              size="lg"
              tone="accent"
              onOpenChange={() => setTags((all) => all.filter((each) => each !== tag))}
            >
              {tag}
            </Tag>
          ))}
        </TagGroup>
        <Row>
          <Button
            variant="secondary"
            onPress={() => {
              const next = teams.find((tag) => !tags.includes(tag));
              setTags(next ? [...tags, next] : teams);
            }}
          >
            Add
          </Button>
          <Button variant="secondary" onPress={() => setTags(tags.slice(1))}>
            Remove
          </Button>
        </Row>
      </Demo>
      <Demo title="Tag">
        <Row>
          <Tag dot tone="success">
            Active
          </Tag>
          <Tag icon={<Hash />} size="md">
            design
          </Tag>
          <Tag dotColor="#7c3aed">Custom</Tag>
          <Tag disabled>Off</Tag>
        </Row>
        <TagGroup aria-label="Assignees">
          <PersonTag key="a" name="Anna Kowalska" color="blue" />
          <PersonTag key="m" name="Marek Nowak" color="violet" />
        </TagGroup>
      </Demo>
      <Demo title="ChoiceChip">
        <TagGroup aria-label="Status" role="group">
          <ChoiceChip key="open" size="md" defaultPressed>
            Open
          </ChoiceChip>
          <ChoiceChip key="done" size="md">
            Done
          </ChoiceChip>
          <ChoiceChip key="mine" size="md">
            Assigned to me
          </ChoiceChip>
        </TagGroup>
      </Demo>
    </>
  );
}

export function Dividers() {
  const labels = ['or continue with', 'Today', ''];
  const [step, setStep] = useState(0);
  return (
    <Demo title="Divider and ColorDot">
      <Text size="md">Above</Text>
      <Divider />
      <Divider variant="inset" />
      <Divider>{labels[step % labels.length]}</Divider>
      <Button variant="secondary" onPress={() => setStep(step + 1)}>
        Change the label
      </Button>
      <View className="flex-row items-center gap-3">
        <ColorDot color="#dc2626" />
        <Text size="md">Bug</Text>
        <Divider orientation="vertical" />
        <ColorDot color="#7c3aed" />
        <Text size="md">Feature</Text>
      </View>
    </Demo>
  );
}
