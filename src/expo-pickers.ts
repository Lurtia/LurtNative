// `@lurtia/lurt-native/expo-pickers`: needs `expo-image-picker` and
// `expo-document-picker`, which the rest of the library does without.
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';

import type { PickedFile } from './components/forms/file-upload/files';
import { acceptList } from './components/forms/file-upload/files';
import type { FilePicker } from './components/forms/file-upload/picker';

const fromImage = (asset: ImagePicker.ImagePickerAsset): PickedFile => ({
  uri: asset.uri,
  name: asset.fileName ?? asset.uri.split('/').pop() ?? 'photo.jpg',
  ...(asset.fileSize !== undefined && { size: asset.fileSize }),
  mimeType: asset.mimeType ?? 'image/jpeg',
});

/** The camera, the photo library and the file browser, through Expo's pickers. */
export function expoFilePicker(): FilePicker {
  return {
    camera: async ({ capture }) => {
      const { granted } = await ImagePicker.requestCameraPermissionsAsync();
      if (!granted) throw new Error('Camera access was not granted');
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.9,
        cameraType: capture === 'user' ? ImagePicker.CameraType.front : ImagePicker.CameraType.back,
      });
      return result.canceled ? [] : result.assets.map(fromImage);
    },
    library: async ({ multiple, limit }) => {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.9,
        allowsMultipleSelection: multiple,
        ...(multiple && limit !== undefined && limit > 0 && { selectionLimit: limit }),
      });
      return result.canceled ? [] : result.assets.map(fromImage);
    },
    files: async ({ accept, multiple }) => {
      // The system filters by MIME type; extensions are checked afterwards.
      const types = acceptList(accept);
      const result = await DocumentPicker.getDocumentAsync({
        type: types.length && types.every((type) => type.includes('/')) ? types : '*/*',
        multiple,
        copyToCacheDirectory: true,
      });
      return result.canceled
        ? []
        : result.assets.map(({ uri, name, size, mimeType }) => ({
            uri,
            name,
            ...(size !== undefined && { size }),
            ...(mimeType !== undefined && { mimeType }),
          }));
    },
  };
}
