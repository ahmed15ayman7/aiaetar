namespace Aiaetar.WebAPI.Helpers;

// Endpoints that always work on the real database, whatever environment the admin is switched to: accounts,
// sign-in, permissions, institute settings and partner keys are real in both environments.
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public sealed class LiveDataAttribute : Attribute;
