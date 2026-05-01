import axios from 'axios';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';
import React, { useRef, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

export default function ReceiptCamera() {
  const [permission, requestPermission] = useCameraPermissions();
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<any>(null);


  const cameraRef = useRef<any>(null);

  // ← Change this when testing on real phone
  const SERVER_URL = "https://your-app.onrender.com";  

  if (!permission) {
    return (
      <View style={styles.center}>
        <Text>Запрашиваем доступ к камере...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text>Нет доступа к камере</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Дать доступ к камере</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const takePicture = async () => {
    if (!cameraRef.current || isProcessing) return;

    setIsProcessing(true);

    try {
    const photo = await cameraRef.current.takePictureAsync({
      quality: 0.3,        
      base64: true,
      skipProcessing: true 
    });

    const compressed = await ImageManipulator.manipulateAsync(
        photo.uri,
        [{ resize: { width: 800 } }], 
        { compress: 0.4, format: ImageManipulator.SaveFormat.JPEG, base64: true }
      );

      if (!photo?.base64) {
        Alert.alert("Ошибка", "Не удалось сделать фото");
        return;
      }

      const response = await axios.post(`${SERVER_URL}/scan-receipt`, {
        imageBase64: compressed.base64,
      });

      if (response.data.success) {
        setResult(response.data);
      } else {
        Alert.alert("Ошибка", response.data.error || "Не удалось распознать чек");
      }
    } catch (err: any) {
      console.error("Request error:", err.message);
      Alert.alert("Ошибка", "Не удалось подключиться к серверу");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <View style={styles.container}>
      {!result ? (
        // Camera View
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing="back"
        >
          <View style={styles.overlay}>
            <Text style={styles.instruction}>
              Наведите камеру на чек{'\n'}и нажмите кнопку ниже
            </Text>

            <TouchableOpacity
              style={[styles.captureButton, isProcessing && styles.disabledButton]}
              onPress={takePicture}
              disabled={isProcessing}
            >
              <Text style={styles.captureButtonText}>
                {isProcessing ? "Обрабатываем чек..." : "📸 Сфотографировать чек"}
              </Text>
            </TouchableOpacity>
          </View>
        </CameraView>
      ) : (
        // Result View with Back Button
        <ScrollView style={styles.resultContainer}>
          
          {/* ← Back Button Added Here */}
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => setResult(null)}
          >
            <Text style={styles.backButtonText}>← Назад к камере</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Результат распознавания</Text>

          {result.total && (
            <Text style={styles.totalText}>
              Итого: <Text style={{ fontWeight: 'bold' }}>{result.total} ₽</Text>
            </Text>
          )}

          <Text style={styles.subtitle}>
            Найдено товаров: {result.count || result.items?.length || 0}
          </Text>

          {result.items?.map((item: any, index: number) => (
            <View key={index} style={styles.itemCard}>
              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.itemPrice}>{item.price} ₽</Text>
            </View>
          ))}

          <TouchableOpacity 
            style={styles.newScanButton}
            onPress={() => setResult(null)}
          >
            <Text style={styles.newScanText}>Сфотографировать новый чек</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 50,
  },
  instruction: {
    color: 'white',
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 30,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 12,
    borderRadius: 10,
  },
  captureButton: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 50,
  },
  captureButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  disabledButton: {
    backgroundColor: '#666',
  },

  // Result Screen Styles
  resultContainer: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f8f9fa',
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 15,
    padding: 8,
  },
  backButtonText: {
    color: '#007AFF',
    fontSize: 18,
    fontWeight: '500',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  totalText: {
    fontSize: 22,
    color: '#007AFF',
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 18,
    marginBottom: 16,
    fontWeight: '500',
  },
  itemCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#eee',
  },
  itemName: {
    fontSize: 16,
    lineHeight: 22,
  },
  itemPrice: {
    fontSize: 20,
    fontWeight: '600',
    color: '#34C759',
    marginTop: 6,
  },
  newScanButton: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 30,
  },
  newScanText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },

  // Permission Screen
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  button: {
    marginTop: 20,
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});