import { useLocalSearchParams } from 'expo-router';
import { ExerciseDetailScreen } from '../../../features/workout/ExerciseDetailScreen';

export default function TreinoExercicioScreen() {
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  return <ExerciseDetailScreen id={id} from={from} />;
}
