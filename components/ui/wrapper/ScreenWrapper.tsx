import { ScrollView, RefreshControl, RefreshControlProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { VStack } from "../vstack";

interface ScreenWrapperProps extends React.ComponentProps<typeof SafeAreaView> {
  refreshControlProps?: RefreshControlProps;
  useScrollView?: boolean;
}

export function ScrollViewScreenWrapper({
  children,
  refreshControlProps,
  ...rest
}: ScreenWrapperProps) {
  return (
    <ScreenWrapper {...rest}>
      <ScrollView
        className="flex"
        contentContainerClassName="grow"
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={() => {}}
            {...refreshControlProps}
          />
        }
      >
        {children}
      </ScrollView>
    </ScreenWrapper>
  );
}

export function ScreenWrapper({
  className,
  children,
  edges = ["left", "right", "bottom"],
  ...rest
}: ScreenWrapperProps) {
  return (
    <SafeAreaView
      className={`flex flex-1 bg-background-100 px-4 ${className}`}
      edges={edges}
      {...rest}
    >
      <VStack className="flex h-full justify-between">{children}</VStack>
    </SafeAreaView>
  );
}
