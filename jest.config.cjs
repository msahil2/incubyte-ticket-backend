module.exports = {
    testEnvironment: "node",

    preset: "ts-jest",

    testMatch: ["**/*.test.ts"],

    transform: {
        "^.+\\.tsx?$": [
            "ts-jest",
            {
                tsconfig: {
                    module: "CommonJS",
                    target: "ES2022",
                    esModuleInterop: true,
                },
            },
        ],
    },

    clearMocks: true,
};