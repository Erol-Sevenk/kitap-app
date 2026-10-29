import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface StarRatingProps {
  rating: number;
  onRatingChange: (rating: number) => void;
}

export default function StarRating({ rating, onRatingChange }: StarRatingProps) {
  return (
    <View style={styles.container}>
      {[1, 2, 3, 4, 5].map((star) => (
        <TouchableOpacity 
          key={star} 
          onPress={() => onRatingChange(star)}
          activeOpacity={0.7}
          style={styles.starButton}
        >
          <Ionicons 
            name={star <= rating ? 'star' : 'star-outline'} 
            size={40} 
            color={star <= rating ? '#FFD700' : '#DEE2E6'} 
          />
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', justifyContent: 'center', marginVertical: 16 },
  starButton: { marginHorizontal: 4 }
});