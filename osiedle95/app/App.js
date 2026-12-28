/*
 * Natywna obudowa gry: pelny ekran, wibracje, niewygaszany wyswietlacz.
 * Sama gra to jeden plik HTML (gra.js), wiec dziala bez internetu.
 */

import { useEffect, useRef, useState } from "react";
import { AppState, StyleSheet } from "react-native";
import { isRunningInExpoGo } from "expo";
import * as Haptics from "expo-haptics";
import { useKeepAwake } from "expo-keep-awake";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { WebView } from "react-native-webview";
import gra from "./gra";

if (!isRunningInExpoGo()) SplashScreen.setOptions({ duration: 300, fade: true });
SplashScreen.preventAutoHideAsync();

// Adres nie istnieje i nic z niego nie pobieramy: to tylko nazwa szuflady,
// w ktorej WebView trzyma rekord miedzy uruchomieniami.
const SOURCE = { html: gra, baseUrl: "https://osiedle95.invalid/" };

const { ImpactFeedbackStyle: Impact, NotificationFeedbackType: Notice } = Haptics;
const BUZZ = {
  light: () => Haptics.impactAsync(Impact.Light),
  medium: () => Haptics.impactAsync(Impact.Medium),
  heavy: () => Haptics.impactAsync(Impact.Heavy),
  success: () => Haptics.notificationAsync(Notice.Success),
  error: () => Haptics.notificationAsync(Notice.Error),
};

function onMessage({ nativeEvent }) {
  const buzz = BUZZ[JSON.parse(nativeEvent.data).haptic];
  if (buzz) buzz().catch(() => {}); // telefon bez silniczka tez gra
}

export default function App() {
  useKeepAwake();
  const web = useRef(null);
  // iOS potrafi ubic proces strony w tle; nowy klucz stawia ja od nowa
  const [run, setRun] = useState(0);
  const revive = () => setRun((n) => n + 1);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      const name = state === "active" ? "pageshow" : "pagehide";
      web.current?.injectJavaScript(`window.dispatchEvent(new Event("${name}")); true;`);
    });
    return () => sub.remove();
  }, []);

  return (
    <>
      <StatusBar hidden />
      <WebView
        key={run}
        ref={web}
        source={SOURCE}
        originWhitelist={["*"]}
        style={styles.web}
        containerStyle={styles.web}
        onLoadEnd={() => SplashScreen.hide()}
        onMessage={onMessage}
        onContentProcessDidTerminate={revive}
        onRenderProcessGone={revive}
        // gra zajmuje caly ekran i sama pilnuje wyspy, rogow i gestow
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        textInteractionEnabled={false}
        allowsLinkPreview={false}
        setSupportMultipleWindows={false}
        mediaPlaybackRequiresUserAction={false}
        webviewDebuggingEnabled={__DEV__}
      />
    </>
  );
}

const styles = StyleSheet.create({
  web: { flex: 1, backgroundColor: "#130a24" },
});
