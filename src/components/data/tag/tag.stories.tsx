import type { Meta, StoryObj } from '@storybook/react-native';
import { Hash } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { ChoiceChip } from './choice-chip';
import { PersonTag } from './person-tag';
import { Tag } from './tag';
import { TagGroup } from './tag-group';
import type { TagSize, TagTone } from './tag-variants';

const tones: TagTone[] = ['neutral', 'accent', 'success', 'warning', 'danger', 'info'];
const sizes: TagSize[] = ['sm', 'md', 'lg'];

const meta = {
  title: 'Data/Tag',
  component: Tag,
  args: { tone: 'neutral', size: 'sm', removable: true, disabled: false, children: 'Design' },
  argTypes: {
    tone: { control: 'select', options: tones },
    size: { control: 'inline-radio', options: sizes },
  },
} satisfies Meta<typeof Tag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Tones: Story = {
  render: () => (
    <View className="gap-3">
      {sizes.map((size) => (
        <View key={size} className="flex-row flex-wrap gap-2">
          {tones.map((tone) => (
            <Tag key={tone} size={size} tone={tone} dot>
              {tone}
            </Tag>
          ))}
        </View>
      ))}
      <View className="flex-row gap-2">
        <Tag icon={<Hash />}>Icon</Tag>
        <Tag dotColor="#7c3aed">Custom</Tag>
        <Tag disabled dot>
          Disabled
        </Tag>
        <Tag removable={false}>Fixed</Tag>
      </View>
    </View>
  ),
};

const first = ['Design', 'Engineering', 'Marketing', 'Sales', 'Support'];

function Group() {
  const [tags, setTags] = useState(first);
  return (
    <View className="gap-4">
      <TagGroup aria-label="Teams">
        {tags.map((tag) => (
          <Tag
            key={tag}
            size="md"
            tone="accent"
            onOpenChange={() => setTags((all) => all.filter((each) => each !== tag))}
          >
            {tag}
          </Tag>
        ))}
      </TagGroup>
      <View className="flex-row gap-2">
        <Button
          variant="secondary"
          onPress={() => {
            const next = first.find((tag) => !tags.includes(tag));
            setTags(next ? [...tags, next] : first);
          }}
        >
          Add
        </Button>
        <Button variant="secondary" onPress={() => setTags(tags.slice(1))}>
          Remove first
        </Button>
      </View>
    </View>
  );
}

export const RemovableGroup: Story = { render: () => <Group /> };

export const People: Story = {
  render: () => (
    <TagGroup aria-label="Assignees">
      <PersonTag key="a" name="Anna Kowalska" color="blue" />
      <PersonTag key="m" name="Marek Nowak" color="violet" />
      <PersonTag key="j" name="Julia Sikora" />
    </TagGroup>
  ),
};

export const Chips: Story = {
  render: () => (
    <TagGroup aria-label="Filters" role="group">
      <ChoiceChip key="open" size="md" defaultPressed>
        Open
      </ChoiceChip>
      <ChoiceChip key="done" size="md">
        Done
      </ChoiceChip>
      <ChoiceChip key="mine" size="md">
        Assigned to me
      </ChoiceChip>
      <ChoiceChip key="off" size="md" disabled>
        Archived
      </ChoiceChip>
    </TagGroup>
  ),
};
