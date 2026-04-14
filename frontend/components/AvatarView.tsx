import { GLView } from 'expo-gl';
import { Renderer } from 'expo-three';
import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';
import React, { useRef, useImperativeHandle, forwardRef, useCallback } from 'react';
import { StyleSheet } from 'react-native';
import { Asset } from 'expo-asset';

// Gesture dictionary loaded from JSON so new mappings
// can be added without changing TypeScript code.
// Keys are gloss words (e.g. "GOOD", "MORNING") and values
// are human-readable animation labels that should appear
// as substrings in the GLB's clip names (e.g. "Wave").
// eslint-disable-next-line @typescript-eslint/no-var-requires
const GESTURE_DICTIONARY: Record<string, string> = require('../assets/gestureDictionary.json');

function resolveClipName(glossWord: string, clips: string[]) {
  const key = glossWord.toUpperCase();
  const pref = GESTURE_DICTIONARY[key];

  if (pref) {
    const lowerPref = pref.toLowerCase();
    const match = clips.find(c => c.toLowerCase().includes(lowerPref));
    if (match) return match;
  }

  const idle = clips.find(c => /idle/i.test(c));
  return idle ?? clips[0];
}

export interface AvatarViewRef {
  play: (gestureName: string) => void;
  playSequence: (gestureNames: string[]) => void;
}

const AvatarView = forwardRef<AvatarViewRef>((_, ref) => {

  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionsRef = useRef<Record<string, THREE.AnimationAction>>({});
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const stopAllActions = () => {
    Object.values(actionsRef.current).forEach(action => {
      action.stop();
    });
  };

  const clearAllTimers = () => {
    timersRef.current.forEach(t => clearTimeout(t));
    timersRef.current = [];
  };

  useImperativeHandle(ref, () => ({
    play(gestureName: string) {
      const clips = Object.keys(actionsRef.current);
      if (!clips.length) return;

      clearAllTimers();
      stopAllActions();

      const clipName = resolveClipName(gestureName, clips);
      const action = actionsRef.current[clipName];
      if (!action) return;

      action.reset();
      action.setLoop(THREE.LoopOnce, 0);
      action.clampWhenFinished = true;
      action.play();

      const timer = setTimeout(() => {
        action.stop();
      }, 3000);
      timersRef.current.push(timer);
    },

    playSequence(gestures: string[]) {
      const clips = Object.keys(actionsRef.current);
      if (!clips.length || !gestures.length) return;

      clearAllTimers();
      stopAllActions();

      const PLAY_DURATION = 3000;

      gestures.forEach((g, index) => {
        const delay = index * PLAY_DURATION;
        const timer = setTimeout(() => {
          stopAllActions();

          const clipName = resolveClipName(g, clips);
          const action = actionsRef.current[clipName];
          if (!action) {
            return;
          }

          action.reset();
          action.setLoop(THREE.LoopOnce, 0);
          action.clampWhenFinished = true;
          action.play();

          const stopTimer = setTimeout(() => {
            action.stop();
          }, PLAY_DURATION);
          timersRef.current.push(stopTimer);
        }, delay);

        timersRef.current.push(timer);
      });
    }
  }));

  const onContextCreate = useCallback(async (gl: any) => {

    const renderer = new Renderer({ gl });

    renderer.setSize(gl.drawingBufferWidth, gl.drawingBufferHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);

    const camera = new THREE.PerspectiveCamera(
      45,
      gl.drawingBufferWidth / gl.drawingBufferHeight,
      0.1,
      100
    );

    camera.position.set(0, 1.5, 3);

    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambient);

    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(2, 4, 3);
    scene.add(light);

    try {

      const asset = Asset.fromModule(
        require('../assets/images/RobotExpressive.glb')
      );

      await asset.downloadAsync();

      const loader = new GLTFLoader();

      const gltf = await new Promise<any>((resolve, reject) => {
        loader.load(asset.localUri!, resolve, undefined, reject);
      });

      const model = gltf.scene;

      scene.add(model);

      // Slightly smaller avatar so it sits comfortably in the top area.
      model.scale.set(0.5, 0.5, 0.5);
      model.position.set(0, 0.5, 0);

      const mixer = new THREE.AnimationMixer(model);
      mixerRef.current = mixer;

      const actions: Record<string, THREE.AnimationAction> = {};

      gltf.animations.forEach((clip: THREE.AnimationClip) => {

        const action = mixer.clipAction(clip);
        actions[clip.name] = action;

      });

      actionsRef.current = actions;

    } catch (err) {

      console.log("GLB LOAD ERROR:", err);

      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 1, 0.3),
        new THREE.MeshStandardMaterial({ color: 'blue' })
      );

      scene.add(box);

    }

    const clock = new THREE.Clock();

    const render = () => {

      requestAnimationFrame(render);

      const delta = clock.getDelta();

      if (mixerRef.current) {
        mixerRef.current.update(delta);
      }

      renderer.render(scene, camera);

      gl.endFrameEXP();

    };

    render();

  }, []);

  return <GLView style={styles.gl} onContextCreate={onContextCreate} />;

});

const styles = StyleSheet.create({
  gl: {
    flex: 1,
    width: '100%',
  },
});

export default AvatarView;