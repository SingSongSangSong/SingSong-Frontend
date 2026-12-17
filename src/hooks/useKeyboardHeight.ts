import {useEffect, useState} from 'react';
import {Keyboard, Platform} from 'react-native';

// iOS 키보드는 화면 위에 겹쳐 떠서 아래 입력창을 덮는다. 안드로이드는 adjustResize가 창을 줄여 주므로 0.
const useKeyboardHeight = () => {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'ios') {
      return;
    }
    const show = Keyboard.addListener('keyboardWillShow', e =>
      setHeight(e.endCoordinates.height),
    );
    const hide = Keyboard.addListener('keyboardWillHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
};

export default useKeyboardHeight;
