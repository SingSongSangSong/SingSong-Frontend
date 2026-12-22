import React, {useMemo} from 'react';
import {Path, Rect, Svg} from 'react-native-svg';
import qrcode from 'qrcode-generator';

const MARGIN = 4; // 둘레 빈칸. 이보다 좁으면 못 읽는 카메라가 있다

// 테마와 상관없이 흰 바탕에 검은 칸: 뒤집으면 못 읽는 카메라가 있다.
const QrCode = ({value, size}: {value: string; size: number}) => {
  const {side, d} = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(value);
    qr.make();
    const n = qr.getModuleCount();
    let path = '';
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (qr.isDark(y, x)) {
          path += `M${x + MARGIN} ${y + MARGIN}h1v1h-1z`;
        }
      }
    }
    return {side: n + MARGIN * 2, d: path};
  }, [value]);
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${side} ${side}`}>
      <Rect width={side} height={side} fill="#FFFFFF" />
      <Path d={d} fill="#000000" />
    </Svg>
  );
};

export default QrCode;
