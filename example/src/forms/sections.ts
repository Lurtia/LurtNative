// The `Examples` story of each control, so that they are written once.
import * as fieldStories from '../../../src/components/forms/field/field.stories';
import * as passwordStories from '../../../src/components/forms/password-input/password-input.stories';
import * as searchStories from '../../../src/components/forms/search-input/search-input.stories';
import * as inputGroupStories from '../../../src/components/forms/input-group/input-group.stories';
import * as textareaStories from '../../../src/components/forms/textarea/textarea.stories';
import * as numberStories from '../../../src/components/forms/number-input/number-input.stories';
import * as otpStories from '../../../src/components/forms/otp-input/otp-input.stories';
import * as checkboxGroupStories from '../../../src/components/forms/checkbox-group/checkbox-group.stories';
import * as radioStories from '../../../src/components/forms/radio/radio.stories';
import * as buttonGroupStories from '../../../src/components/forms/button-group/button-group.stories';
import * as toggleStories from '../../../src/components/forms/toggle/toggle.stories';
import * as sliderStories from '../../../src/components/forms/slider/slider.stories';
import * as tagsStories from '../../../src/components/forms/tags-input/tags-input.stories';
import * as comboboxStories from '../../../src/components/forms/combobox/combobox.stories';
import * as dateStories from '../../../src/components/forms/date-picker/date-picker.stories';
import * as timeStories from '../../../src/components/forms/time-picker/time-picker.stories';
import * as titleStories from '../../../src/components/forms/editable-title/editable-title.stories';
import * as fileStories from '../../../src/components/forms/file-upload/file-upload.stories';
import * as pictureStories from '../../../src/components/forms/picture-field/picture-field.stories';
import type { ComponentType } from 'react';

const examples = (story: { render?: unknown }) => story.render as ComponentType;

export const sections: Record<string, [title: string, Examples: ComponentType]> = {
  field: ['Field', examples(fieldStories.Examples)],
  password: ['PasswordInput', examples(passwordStories.Examples)],
  search: ['SearchInput', examples(searchStories.Examples)],
  inputGroup: ['InputGroup', examples(inputGroupStories.Examples)],
  textarea: ['Textarea', examples(textareaStories.Examples)],
  number: ['NumberInput', examples(numberStories.Examples)],
  otp: ['OtpInput', examples(otpStories.Examples)],
  checkboxGroup: ['CheckboxGroup', examples(checkboxGroupStories.Examples)],
  radio: ['Radio', examples(radioStories.Examples)],
  buttonGroup: ['ButtonGroup', examples(buttonGroupStories.Examples)],
  toggle: ['Toggle', examples(toggleStories.Examples)],
  slider: ['Slider', examples(sliderStories.Examples)],
  tags: ['TagsInput', examples(tagsStories.Examples)],
  combobox: ['Combobox', examples(comboboxStories.Examples)],
  date: ['DatePicker', examples(dateStories.Examples)],
  time: ['TimePicker', examples(timeStories.Examples)],
  title: ['EditableTitle', examples(titleStories.Examples)],
  file: ['FileUpload', examples(fileStories.Examples)],
  picture: ['PictureField', examples(pictureStories.Examples)],
};
