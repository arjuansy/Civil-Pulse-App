// Mock lucide-react-native icons as lightweight View stubs for deterministic UI tests
jest.mock("lucide-react-native", () => {
  const mockReact = require("react");
  const { View: MockView } = require("react-native");

  return new Proxy(
    {},
    {
      get: (_target, prop: string) => {
        const MockIcon = (props: Record<string, unknown>) =>
          mockReact.createElement(MockView, {
            ...props,
            testID: typeof props.testID === "string" ? props.testID : `icon-${prop}`,
          });
        MockIcon.displayName = `Mock${prop}`;
        return MockIcon;
      },
    },
  );
});

// Mock react-native-safe-area-context insets for modal & screen integration tests
jest.mock("react-native-safe-area-context", () => {
  const actual = jest.requireActual("react-native-safe-area-context");
  return {
    ...actual,
    SafeAreaProvider: ({ children }: { children: unknown }) => children,
    SafeAreaView: ({ children }: { children: unknown }) => children,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});
