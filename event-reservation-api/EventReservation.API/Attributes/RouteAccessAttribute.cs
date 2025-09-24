using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using System.Security.Claims;

namespace EventReservation.API.Attributes;

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = false)]
public class RouteAccessAttribute(string requiredRoute) : Attribute, IAuthorizationFilter
{
    private readonly string _requiredRoute = requiredRoute ?? throw new ArgumentNullException(nameof(requiredRoute));

    public void OnAuthorization(AuthorizationFilterContext context)
    {
        // Check if user is authenticated
        System.Security.Principal.IIdentity? identity = context.HttpContext.User.Identity;
        if (identity == null || !identity.IsAuthenticated)
        {
            context.Result = new UnauthorizedResult();
            return;
        }

        // Get allowed routes from JWT claims
        List<string> allowedRoutes = [.. context.HttpContext.User.FindAll("allowed_route").Select(c => c.Value)];

        // Check if user has access to the required route
        if (!allowedRoutes.Contains(_requiredRoute))
        {
            context.Result = new ForbidResult();
            return;
        }
    }
}
