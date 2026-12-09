import React from 'react';
import { StyleSheet, View, Text, Image } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const BRAND_LOGO = require('../../../assets/brand-logo.png');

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
      {showLogo ? (
        <Image
          source={BRAND_LOGO}
          style={[
            styles.logo,
            {
              width: isVertical ? 54 : compact ? 44 : 36,
              height: isVertical ? 44 : compact ? 34 : 36,
            },
          ]}
          resizeMode="contain"
        />
      ) : null}

      <View style={[styles.textBlock, isVertical && styles.verticalTextBlock]}>
        {/* ADMIZAN Wordmark */}
        <View style={[styles.titleRow, isVertical && styles.verticalTitleRow]}>
          <Text
            style={[
              styles.brandTitle,
              { color: primaryColor, fontSize: activeTitleSize, lineHeight },
            ]}
            numberOfLines={1}
          >
            ADMIZ
          </Text>

          {/* Last 'A' in Dual Color + Curved White Gap */}
          <View style={styles.dualAContainer}>
            <Text
              style={[
                styles.brandTitle,
                { color: primaryColor, fontSize: activeTitleSize, lineHeight },
              ]}
            >
              A
            </Text>

            <View style={styles.dualATopClip} pointerEvents="none">
              <Text
                style={[
                  styles.brandTitle,
                  { color: secondaryColor, fontSize: activeTitleSize, lineHeight },
                ]}
              >
                A
              </Text>
            </View>

            <View style={styles.dualACurveGap} pointerEvents="none">
              <Svg width={24} height={16} viewBox="0 0 24 16" fill="none">
  <Path
    d="M1 10.5C7 3.5 15 2.5 23 4.5"
    stroke="#FFFFFF"
    strokeWidth="2.4"
    strokeLinecap="round"
  />
</Svg>
            </View>
          </View>

          {/* Full 'N' with extra right room so italic slant is never clipped */}
          <Text
            style={[
              styles.brandTitle,
              styles.lastLetterN,
              { color: primaryColor, fontSize: activeTitleSize, lineHeight },
            ]}
            numberOfLines={1}
          >
            N
          </Text>
        </View>

        {/* Two-Tone Subtitle */}
        <Text
          style={[styles.brandSubtitle, { fontSize: activeSubtitleSize }]}
          numberOfLines={1}
        >
          <Text style={{ color: primaryColor }}>{subtitleLeft} </Text>
          <Text style={{ color: secondaryColor }}>{subtitleRight}</Text>
        </Text>

        {/* Bottom Yellow Curved Swoosh */}
        <View
          style={[styles.curveWrapper, isVertical && styles.verticalCurveWrapper]}
          pointerEvents="none"
        >
          <Svg
            width={isVertical ? 116 : compact ? 78 : 118}
            height={isVertical ? 11 : compact ? 8 : 11}
            viewBox="0 0 140 16"
            fill="none"
          >
            <Path
              d="M4 13.5C40 3.5 94 2.5 136 11.5C98 6.2 50 7.8 4 13.5Z"
              fill={curveColor}
            />
          </Svg>
        </View>
      </View>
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