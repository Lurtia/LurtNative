import {
  Button,
  Heading,
  IconButton,
  KeyboardAvoidingContainer,
  SafeArea,
  Text,
  TextField,
} from '@lurtia/lurt-native';
import { ArrowLeft } from 'lucide-react-native';
import { useState } from 'react';
import { Keyboard, ScrollView, View } from 'react-native';

export function KeyboardScreen({ onBack }: { onBack: () => void }) {
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState<string[]>([]);
  return (
    <SafeArea edges={['top', 'left', 'right']}>
      <KeyboardAvoidingContainer
        footer={
          <View className="gap-2 p-4">
            <TextField label="Message" value={message} onChangeText={setMessage} />
            <Button
              onPress={() => {
                if (message) setSent([...sent, message]);
                setMessage('');
                Keyboard.dismiss();
              }}
            >
              Send
            </Button>
          </View>
        }
      >
        <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
          <View className="flex-row items-center gap-3">
            <IconButton variant="secondary" aria-label="Back" onPress={onBack}>
              <ArrowLeft />
            </IconButton>
            <Heading level="h4">SafeArea and keyboard</Heading>
          </View>
          <Text size="md" tone="muted">
            The field and the button ride on the keyboard.
          </Text>
          {sent.map((text, index) => (
            <Text key={index} size="md">
              {text}
            </Text>
          ))}
        </ScrollView>
      </KeyboardAvoidingContainer>
    </SafeArea>
  );
}
