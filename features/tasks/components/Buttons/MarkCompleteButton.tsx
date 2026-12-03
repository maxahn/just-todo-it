import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Check } from "lucide-react-native";
import { ComponentProps } from "react";

export function MarkCompleteButton({ ...rest }: ComponentProps<typeof Button>) {
  return (
    <Button size="lg" variant="outline" action="positive" {...rest}>
      <ButtonIcon as={Check} className="mr-1" />
      <ButtonText>Mark Complete</ButtonText>
    </Button>
  );
}
