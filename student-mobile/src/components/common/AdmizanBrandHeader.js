import React from 'react';
import { StyleSheet, View, Text, Image } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const BRAND_LOGO = require('../../../assets/brand_icon.png');

export default function AdmizanBrandHeader({
  showLogo = true,
  layout = 'horizontal', // 'horizontal' | 'vertical'
  subtitleLeft = 'Your Choice Your College',
  subtitleRight = 'Your Future',
  primaryColor = '#071d49',
  secondaryColor = '#0284c7',
  curveColor = '#f59e0b',
  titleSize = 17,
  subtitleSize = 8,
  compact = true,
}) {
  const isVertical = layout === 'vertical';
  const activeTitleSize = compact ? Math.min(titleSize, 15.5) : titleSize;
  const activeSubtitleSize = compact ? Math.min(subtitleSize, 7.5) : subtitleSize;
  const lineHeight = Math.round(activeTitleSize * 1.2);

 return (
    <View style={[styles.row, isVertical && styles.verticalRow]}>
      <Image
        source={BRAND_LOGO}
        style={{
          width: isVertical ? 210 : compact ? 130 : 170,
          height: isVertical ? 64 : compact ? 38 : 50,
        }}
        resizeMode="contain"
      />
    </View>
  );
  
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    minWidth: 0,
  },
  verticalRow: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logo: {
    flexShrink: 0,
  },
  textBlock: {
    alignItems: 'flex-start',
    justifyContent: 'center',
    flexShrink: 1,
    minWidth: 0,
    paddingRight: 8,
  },
  verticalTextBlock: {
    alignItems: 'center',
    paddingRight: 0,
  },
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'baseline',
    alignSelf: 'flex-start',
    flexShrink: 0,
    paddingRight: 6,
  },
  verticalTitleRow: {
    alignSelf: 'center',
  },
  dualAContainer: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dualATopClip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '52%',
    overflow: 'hidden',
  },
  dualACurveGap: {
    position: 'absolute',
    top: '36%',
    left: -1,
    right: -1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lastLetterN: {
    paddingRight: 9,
    marginRight: 4,
  },
 brandTitle: {
    fontFamily: 'Prompt_800ExtraBold',
    fontWeight: '800',
    fontStyle: 'italic',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  brandSubtitle: {
    fontFamily: 'Prompt_700Bold_Italic',
    fontWeight: '700',
    fontStyle: 'italic',
    letterSpacing: 0.05,
    marginTop: 1,
    includeFontPadding: false,
  },
  curveWrapper: {
    alignSelf: 'flex-end',
    marginTop: 2,
    marginRight: 4,
  },
  verticalCurveWrapper: {
    alignSelf: 'center',
    marginRight: 0,
  },
});