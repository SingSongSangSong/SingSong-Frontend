declare module '*.svg' {
  import React from 'react';
  import {SvgProps} from 'react-native-svg';
  const content: React.FC<SvgProps>;
  export default content;
}

// react-native-vector-icons 10 ships no types; @types package is not installed.
declare module 'react-native-vector-icons/*' {
  import React from 'react';
  import {TextProps} from 'react-native';
  const Icon: React.FC<
    TextProps & {name: string; size?: number; color?: string}
  >;
  export default Icon;
}
