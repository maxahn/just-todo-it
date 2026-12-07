import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { Zap } from "lucide-react-native";

interface DistractionButtonProps {
  count: number;
  onPress: () => void;
}

export function DistractionButton({ count, onPress }: DistractionButtonProps) {
  return (
    <View className="absolute bottom-4 right-4 z-10">
      <Pressable
        onPress={onPress}
        className="w-14 h-14 rounded-full bg-rose-500 items-center justify-center shadow-lg active:bg-rose-600"
      >
        <Zap size={22} color="white" fill="white" />
        {count > 0 ? (
          <View className="absolute -top-1 -right-1 bg-white rounded-full min-w-[22px] h-[22px] items-center justify-center px-1 border border-rose-500">
            <Text className="text-xs font-bold text-rose-600">{count}</Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}
