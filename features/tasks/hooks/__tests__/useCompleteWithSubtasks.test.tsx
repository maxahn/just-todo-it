import { act, renderHook } from "@testing-library/react-native";
import { createTestStore, testStoreWrapper } from "@/test-utils/testStore";
import { SUBTASK_TABLE_ID } from "@/store";
import { useCompleteWithSubtasks } from "../useCompleteWithSubtasks";

jest.mock("@/features/tasks/remote", () => ({
  remoteSource: {
    pullChanges: jest.fn(),
    closeTask: jest.fn(),
    reopenTask: jest.fn(),
  },
}));

function render(
  testStore: ReturnType<typeof createTestStore>,
  args: {
    taskId: string;
    hasBreakdown: boolean;
    incompleteSubtaskCount: number;
    onComplete: () => void | Promise<void>;
  },
) {
  return renderHook(() => useCompleteWithSubtasks(args), {
    wrapper: testStoreWrapper(testStore),
  });
}

describe("useCompleteWithSubtasks", () => {
  test("no breakdown: requestComplete completes immediately, no dialog", async () => {
    const testStore = createTestStore();
    const onComplete = jest.fn();
    const { result } = await render(testStore, {
      taskId: "t1",
      hasBreakdown: false,
      incompleteSubtaskCount: 0,
      onComplete,
    });

    await act(async () => {
      result.current.requestComplete();
    });

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(result.current.showConfirm).toBe(false);
  });

  test("breakdown with incomplete subtasks: requestComplete opens the dialog instead of completing", async () => {
    const testStore = createTestStore();
    const onComplete = jest.fn();
    const { result } = await render(testStore, {
      taskId: "t1",
      hasBreakdown: true,
      incompleteSubtaskCount: 2,
      onComplete,
    });

    await act(async () => {
      result.current.requestComplete();
    });

    expect(onComplete).not.toHaveBeenCalled();
    expect(result.current.showConfirm).toBe(true);
  });

  test("confirm: marks remaining subtasks complete, runs onComplete, closes the dialog", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(SUBTASK_TABLE_ID, "a", {
      parentTaskId: "t1",
      title: "Part 1",
      order: 0,
      isCompleted: false,
    });
    store.setRow(SUBTASK_TABLE_ID, "b", {
      parentTaskId: "t1",
      title: "Part 2",
      order: 1,
      isCompleted: false,
    });
    const onComplete = jest.fn();
    const { result } = await render(testStore, {
      taskId: "t1",
      hasBreakdown: true,
      incompleteSubtaskCount: 2,
      onComplete,
    });

    await act(async () => {
      result.current.requestComplete();
    });
    await act(async () => {
      await result.current.confirm();
    });

    expect(store.getCell(SUBTASK_TABLE_ID, "a", "isCompleted")).toBe(true);
    expect(store.getCell(SUBTASK_TABLE_ID, "b", "isCompleted")).toBe(true);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(result.current.showConfirm).toBe(false);
  });

  test("cancel: closes the dialog without completing", async () => {
    const testStore = createTestStore();
    const onComplete = jest.fn();
    const { result } = await render(testStore, {
      taskId: "t1",
      hasBreakdown: true,
      incompleteSubtaskCount: 1,
      onComplete,
    });

    await act(async () => {
      result.current.requestComplete();
    });
    await act(async () => {
      result.current.cancel();
    });

    expect(result.current.showConfirm).toBe(false);
    expect(onComplete).not.toHaveBeenCalled();
  });
});
