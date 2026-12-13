<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Some shared hosts drop the Authorization header; the site also sends the token as X-Auth-Token. */
class AcceptTokenHeader
{
    public function handle(Request $request, Closure $next): Response
    {
        if (!$request->bearerToken() && $request->header('X-Auth-Token')) {
            $request->headers->set('Authorization', 'Bearer '.$request->header('X-Auth-Token'));
        }

        return $next($request);
    }
}
