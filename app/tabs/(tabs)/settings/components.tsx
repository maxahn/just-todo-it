import { Box } from "@/components/ui/box";
import { HStack } from "@/components/ui/hstack";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { ScrollViewScreenWrapper } from "@/components/ui/wrapper/ScreenWrapper";
import {
  DurationStepper,
  InsightCallout,
  MetricCard,
  StatusChip,
  TaskStateCard,
  TimerDial,
  VarianceChart,
} from "@/components/tempo";
import { useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { ReactNode, useState } from "react";

function Section({
  index,
  title,
  children,
}: {
  index: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <VStack space="md">
      <HStack space="sm" className="items-center">
        <Box className="rounded bg-indigo-100 px-2 py-0.5">
          <Text className="font-jetbrains-bold text-xs text-indigo-700">
            {index}
          </Text>
        </Box>
        <Text className="font-jakarta-semibold text-sm uppercase tracking-wider text-slate-700">
          {title}
        </Text>
      </HStack>
      {children}
    </VStack>
  );
}

const MIN = 60 * 1000;

export default function ComponentLibrary() {
  const router = useRouter();
  const [duration, setDuration] = useState(25);

  return (
    <ScrollViewScreenWrapper>
      <VStack space="2xl" className="py-2">
        <HStack space="md" className="items-center">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            className="h-9 w-9 items-center justify-center rounded-xl bg-background-0 border border-outline-100"
          >
            <ChevronLeft size={20} color="#475569" />
          </Pressable>
          <VStack>
            <Text className="font-jakarta-extrabold text-xl text-typography-900">
              Component Library
            </Text>
            <Text className="font-inter text-xs text-typography-500">
              Mindful Cadence design system
            </Text>
          </VStack>
        </HStack>

        <Section index="01" title="Status & Delta Chips">
          <HStack space="sm" className="flex-wrap">
            <StatusChip tone="pacing" label="Spot on (±5%)" />
            <StatusChip tone="overrun" label="Overtime -07:45" mono />
            <StatusChip tone="buffer" label="Buffer +13m" />
            <StatusChip tone="neutral" label="+29% trend" />
            <StatusChip tone="baseline" label="Baseline Session" />
          </HStack>
        </Section>

        <Section index="02" title="Duration Stepper">
          <DurationStepper value={duration} onChange={setDuration} />
          <Text className="font-inter text-xs text-slate-500">
            Selected: {duration}m
          </Text>
        </Section>

        <Section index="03" title="Temporal Dials">
          <HStack space="md" className="justify-around">
            <TimerDial
              label="Flow Cadence"
              elapsedMs={17.7 * MIN}
              targetMs={25 * MIN}
            />
            <TimerDial
              label="Overrun Notice"
              elapsedMs={37.75 * MIN}
              targetMs={30 * MIN}
            />
          </HStack>
        </Section>

        <Section index="04" title="Rolling Variance">
          <Box className="rounded-2xl border border-slate-100 bg-white p-4">
            <VarianceChart
              data={[
                { label: "S1", deltaMin: -2 },
                { label: "S2", deltaMin: 12 },
                { label: "S3", deltaMin: 0 },
                { label: "S4", deltaMin: -5 },
                { label: "S5", deltaMin: 8 },
              ]}
            />
          </Box>
        </Section>

        <Section index="05" title="Task Cards">
          <VStack space="md">
            <TaskStateCard
              title="Architect GraphQL Schema"
              plannedMin={30}
              spentMin={37.75}
              onAction={() => {}}
            />
            <TaskStateCard
              compact
              title="Weekly Team Cadence"
              plannedMin={20}
              spentMin={20.2}
            />
          </VStack>
        </Section>

        <Section index="06" title="Insight Callout">
          <InsightCallout
            eyebrow="Internalization Takeaway"
            message="Your afternoon focus sessions consistently trend +18% over estimate."
            tip="Add a +15m buffer to deep writing and creative review blocks."
            onApply={() => {}}
            onDismiss={() => {}}
          />
        </Section>

        <Section index="07" title="Metric Card">
          <MetricCard
            title="Daily Temporal Flow"
            badge="1h 35m left"
            wells={[
              { heading: "Budget Plan", value: "4h 15m", sub: "5 tasks planned" },
              {
                heading: "Actual Spent",
                value: "2h 40m",
                sub: "2 completed",
                positive: true,
              },
            ]}
            progressPct={62}
            progressCaption="62% actualized"
            targetLabel="Target: 4h 15m"
          />
        </Section>
      </VStack>
    </ScrollViewScreenWrapper>
  );
}
