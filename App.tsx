import React, { useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { BarlowCondensed_800ExtraBold_Italic } from '@expo-google-fonts/barlow-condensed/800ExtraBold_Italic';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { StoreProvider } from './src/store/StoreContext';
import { Header, Tabs, Tab } from './src/components/TabBar';
import { useLayout, styles as ui } from './src/components/ui';
import { colors as c } from './src/theme/theme';
import MyBag from './src/screens/MyBagScreen';
import Library from './src/screens/SignatureScreen';
import Warmup from './src/screens/StretchingScreen';
import ShotMap from './src/screens/ShotMapScreen';

function Workspace() {
  const [tab, go] = useState<Tab>('bag');
  const [mapTab, setMapTab] = useState('log');
  const [logRequest, setLogRequest] = useState<{ moveId?: string }>();
  const { wide } = useLayout();
  const log = (moveId?: string) => {
    setLogRequest({ moveId });
    go('map');
  };
  const browse = () => go('library');
  return (
    <>
      <Header tab={tab} go={go} liveMap={tab === 'map' && mapTab === 'log'} log={() => log()} />
      <View style={[ui.fill, { backgroundColor: c.bg }]}>
        {tab === 'bag' && <MyBag log={log} browse={browse} />}
        <View style={[ui.fill, tab !== 'map' && { display: 'none' }]}>
          <ShotMap
            browse={browse}
            request={logRequest}
            active={tab === 'map'}
            tab={mapTab}
            setTab={setMapTab}
          />
        </View>
        {tab === 'library' && <Library bag={() => go('bag')} />}
        <View style={[ui.fill, tab !== 'stretch' && { display: 'none' }]}>
          <Warmup />
        </View>
      </View>
      {!wide && <Tabs tab={tab} go={go} />}
    </>
  );
}

export default function App() {
  const [loaded, error] = useFonts({
    CondensedBlackItalic: BarlowCondensed_800ExtraBold_Italic,
    CondensedBold: BarlowCondensed_700Bold,
    InterRegular: Inter_400Regular,
    InterMedium: Inter_500Medium,
    InterSemi: Inter_600SemiBold,
    InterBold: Inter_700Bold,
  });
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={{ flex: 1, backgroundColor: c.ink }}>
        <View style={{ flex: 1, backgroundColor: c.bg }}>
          {loaded || error ? (
            <StoreProvider>
              <Workspace />
            </StoreProvider>
          ) : (
            <ActivityIndicator color={c.orange} style={ui.fill} />
          )}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
