import React, { useCallback, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  StatusBar, Dimensions, Alert, ActivityIndicator,
} from 'react-native';
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Animatable from 'react-native-animatable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ImagePicker from 'react-native-image-crop-picker';

import { Colors } from '../theme/colors';
import { ScanAPI } from '../utils/api';

const { width, height } = Dimensions.get('window');

interface Props {
  navigation: any;
}

const CornerOverlay = () => (
  <View style={styles.overlay} pointerEvents="none">
    {/* Top-left */}
    <View style={[styles.corner, styles.cornerTL]} />
    {/* Top-right */}
    <View style={[styles.corner, styles.cornerTR]} />
    {/* Bottom-left */}
    <View style={[styles.corner, styles.cornerBL]} />
    {/* Bottom-right */}
    <View style={[styles.corner, styles.cornerBR]} />
    {/* Scan line */}
    <Animatable.View
      animation={{ from: { translateY: 0 }, to: { translateY: height * 0.55 } }}
      iterationCount="infinite"
      direction="alternate"
      duration={2200}
      style={styles.scanLine}
    />
  </View>
);

export const CameraScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');
  const camera = useRef<Camera>(null);

  const [flash, setFlash] = useState<'on' | 'off'>('off');
  const [capturing, setCapturing] = useState(false);
  const [autoCapture, setAutoCapture] = useState(true);

  const handleCapture = useCallback(async () => {
    if (!camera.current || capturing) return;
    setCapturing(true);
    try {
      const photo = await camera.current.takePhoto({
        flash,
        enableShutterSound: false,
      });
      const uri = `file://${photo.path}`;
      const result = await ScanAPI.uploadImage(uri);
      navigation.navigate('Edit', { uploadResult: result, uri });
    } catch (e) {
      Alert.alert('Error', 'Failed to capture photo');
    } finally {
      setCapturing(false);
    }
  }, [camera, flash, capturing, navigation]);

  const handleGallery = async () => {
    try {
      const image = await ImagePicker.openPicker({
        mediaType: 'photo',
        cropping: false,
      });
      if (image.path) {
        setCapturing(true);
        const result = await ScanAPI.uploadImage(image.path);
        navigation.navigate('Edit', { uploadResult: result, uri: image.path });
        setCapturing(false);
      }
    } catch {
      setCapturing(false);
    }
  };

  if (!hasPermission) {
    return (
      <View style={styles.permContainer}>
        <Icon name="camera-off" size={64} color={Colors.textMuted} />
        <Text style={styles.permText}>Camera permission required</Text>
        <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
          <Text style={styles.permBtnText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.permContainer}>
        <ActivityIndicator color={Colors.primary} size="large" />
        <Text style={styles.permText}>Loading camera...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      <Camera
        ref={camera}
        style={StyleSheet.absoluteFill}
        device={device}
        isActive
        photo
      />

      {/* Corner overlay */}
      <CornerOverlay />

      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <Icon name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>

        <View style={styles.topCenter}>
          <Animatable.View
            animation="pulse"
            iterationCount="infinite"
            duration={2000}
            style={styles.scanBadge}>
            <Icon name="scan-helper" size={14} color={Colors.accent} />
            <Text style={styles.scanBadgeText}>AUTO SCAN</Text>
          </Animatable.View>
        </View>

        <TouchableOpacity
          style={[styles.iconBtn, flash === 'on' && styles.iconBtnActive]}
          onPress={() => setFlash(f => f === 'on' ? 'off' : 'on')}>
          <Icon name={flash === 'on' ? 'flash' : 'flash-off'} size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Hint text */}
      <View style={styles.hintContainer}>
        <Text style={styles.hintText}>Position document in frame</Text>
      </View>

      {/* Bottom controls */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 20 }]}>
        {/* Gallery */}
        <TouchableOpacity onPress={handleGallery} style={styles.sideBtn}>
          <Icon name="image-outline" size={26} color="#fff" />
          <Text style={styles.sideBtnText}>Gallery</Text>
        </TouchableOpacity>

        {/* Shutter */}
        <TouchableOpacity
          onPress={handleCapture}
          activeOpacity={0.8}
          disabled={capturing}
          style={styles.shutterOuter}>
          {capturing ? (
            <ActivityIndicator color={Colors.primary} size="large" />
          ) : (
            <LinearGradient colors={Colors.gradientPrimary} style={styles.shutterInner}>
              <Icon name="camera" size={30} color="#fff" />
            </LinearGradient>
          )}
        </TouchableOpacity>

        {/* Multi-page placeholder */}
        <TouchableOpacity
          onPress={() => setAutoCapture(a => !a)}
          style={[styles.sideBtn, autoCapture && styles.sideBtnActive]}>
          <Icon
            name="auto-fix"
            size={26}
            color={autoCapture ? Colors.accent : '#fff'}
          />
          <Text style={[styles.sideBtnText, autoCapture && { color: Colors.accent }]}>
            Auto
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const CORNER_SIZE = 28;
const CORNER_WIDTH = 3;
const FRAME_MARGIN = 40;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  permContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  permText: { color: Colors.textSecondary, fontSize: 16 },
  permBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  permBtnText: { color: '#fff', fontWeight: '600' },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  topCenter: { flex: 1, alignItems: 'center' },
  scanBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(6,182,212,0.15)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  scanBadgeText: {
    color: Colors.accent,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnActive: { backgroundColor: 'rgba(245,158,11,0.3)' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderColor: Colors.accent,
  },
  cornerTL: {
    top: FRAME_MARGIN,
    left: FRAME_MARGIN,
    borderTopWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
    borderTopLeftRadius: 4,
  },
  cornerTR: {
    top: FRAME_MARGIN,
    right: FRAME_MARGIN,
    borderTopWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
    borderTopRightRadius: 4,
  },
  cornerBL: {
    bottom: 160,
    left: FRAME_MARGIN,
    borderBottomWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
    borderBottomLeftRadius: 4,
  },
  cornerBR: {
    bottom: 160,
    right: FRAME_MARGIN,
    borderBottomWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
    borderBottomRightRadius: 4,
  },
  scanLine: {
    position: 'absolute',
    top: FRAME_MARGIN,
    left: FRAME_MARGIN,
    right: FRAME_MARGIN,
    height: 2,
    backgroundColor: Colors.accent,
    opacity: 0.7,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 6,
  },
  hintContainer: {
    position: 'absolute',
    bottom: 160,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  hintText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
    letterSpacing: 0.3,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sideBtn: {
    alignItems: 'center',
    gap: 4,
    padding: 8,
  },
  sideBtnActive: {},
  sideBtnText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 11,
  },
  shutterOuter: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
