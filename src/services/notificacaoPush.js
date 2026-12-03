import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { apiRequest } from './api';

const CHAVE_TOKEN_PUSH = '@studio_tatto/token_push_v1';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function obterProjectId() {
  return process.env.EXPO_PUBLIC_EAS_PROJECT_ID
    || Constants.easConfig?.projectId
    || Constants.expoConfig?.extra?.eas?.projectId
    || null;
}

export async function registrarDispositivoPush(sessaoAtiva = () => true) {
  if (Platform.OS === 'web') return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Notificações',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  let permissao = await Notifications.getPermissionsAsync();
  if (permissao.status !== 'granted') {
    permissao = await Notifications.requestPermissionsAsync();
  }
  if (permissao.status !== 'granted') return null;

  const projectId = obterProjectId();
  if (!projectId) {
    console.warn('Configure EXPO_PUBLIC_EAS_PROJECT_ID para ativar push.');
    return null;
  }

  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  if (!sessaoAtiva()) return null;

  await apiRequest('/notificacoes/dispositivos', {
    method: 'PUT',
    body: { token },
  });
  await AsyncStorage.setItem(CHAVE_TOKEN_PUSH, token);
  return token;
}

export async function removerDispositivoPush() {
  const token = await AsyncStorage.getItem(CHAVE_TOKEN_PUSH);
  if (!token) return;

  await apiRequest('/notificacoes/dispositivos', {
    method: 'DELETE',
    body: { token },
  });
  await AsyncStorage.removeItem(CHAVE_TOKEN_PUSH);
}
