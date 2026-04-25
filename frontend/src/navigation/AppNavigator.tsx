import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'react-native';

import { HomeScreen } from '../screens/HomeScreen';
import { CameraScreen } from '../screens/CameraScreen';
import { EditScreen } from '../screens/EditScreen';
import { DocumentScreen } from '../screens/DocumentScreen';
import { OCRScreen } from '../screens/OCRScreen';
import { Colors } from '../theme/colors';

const Stack = createNativeStackNavigator();

export const AppNavigator = () => (
  <NavigationContainer>
    <StatusBar barStyle="light-content" backgroundColor={Colors.background} />
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        animation: 'slide_from_right',
      }}>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen
        name="Camera"
        component={CameraScreen}
        options={{ animation: 'fade_from_bottom' }}
      />
      <Stack.Screen name="Edit" component={EditScreen} />
      <Stack.Screen name="Document" component={DocumentScreen} />
      <Stack.Screen name="OCR" component={OCRScreen} />
    </Stack.Navigator>
  </NavigationContainer>
);
