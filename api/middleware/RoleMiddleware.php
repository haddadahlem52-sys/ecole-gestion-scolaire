<?php
declare(strict_types=1);
function require_role(array $roles): array { $u=require_auth(); if(!in_array($u['role']??'', $roles, true)) respond(['error'=>'Forbidden'],403); return $u; }
