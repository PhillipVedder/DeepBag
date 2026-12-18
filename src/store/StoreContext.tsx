import React, { createContext, useContext, useEffect, useReducer, useState, useRef } from 'react';
import { ActivityIndicator, View, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Action, State, reducer, restore } from './reducer';
import { Button, styles as ui } from '../components/ui';

const KEY = 'deepbag-state-v1';
const Store = createContext<{ state: State; dispatch: React.Dispatch<Action> } | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [initial, setInitial] = useState<State>();
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (active) setInitial(restore(raw));
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [retry]);
  if (error)
    return (
      <View style={ui.center}>
        <Text style={ui.body}>Couldn't open your data. Nothing has been overwritten.</Text>
        <Button
          label="Retry"
          onPress={() => {
            setError(false);
            setRetry((n) => n + 1);
          }}
        />
      </View>
    );
  if (!initial) return <ActivityIndicator style={ui.fill} />;
  return <Loaded initial={initial}>{children}</Loaded>;
}
function Loaded({ initial, children }: { initial: State; children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const queue = useRef(Promise.resolve());
  useEffect(() => {
    if (state === initial) return;
    let active = true;
    // Coalesce rapid taps while a write is in flight. Never race two snapshots.
    queue.current = queue.current.then(async () => {
      if (!active) return;
      try {
        await AsyncStorage.setItem(KEY, JSON.stringify(state));
        if (active) setFailed(false);
      } catch {
        if (active) setFailed(true);
      }
    });
    return () => {
      active = false;
    };
  }, [state, initial, retry]);
  return (
    <Store.Provider value={{ state, dispatch }}>
      {failed && (
        <Button label="Changes not saved. Retry" kind="danger" onPress={() => setRetry((n) => n + 1)} />
      )}
      {children}
    </Store.Provider>
  );
}
export function useStore() {
  const ctx = useContext(Store);
  if (!ctx) throw Error('Missing StoreProvider');
  return ctx;
}
