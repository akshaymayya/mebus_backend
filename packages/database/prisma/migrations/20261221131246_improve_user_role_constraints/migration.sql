-- Prevent duplicate organisation-level role assignments.
CREATE UNIQUE INDEX "user_roles_userId_roleId_org_unique"
ON "user_roles" ("userId", "roleId")
WHERE "branchId" IS NULL;

-- Prevent duplicate branch-level role assignments.
CREATE UNIQUE INDEX "user_roles_userId_roleId_branch_unique"
ON "user_roles" ("userId", "roleId", "branchId")
WHERE "branchId" IS NOT NULL;