-- =============================================
-- Migration: Add 'queued' status to generationStatus CHECK constraint
-- =============================================
-- This script updates the existing CHECK constraint to include 'queued' status
-- Run this if your invoices table already exists

-- Drop the existing constraint
IF EXISTS (
    SELECT * FROM sys.check_constraints 
    WHERE name = 'CK_invoices_generationStatus' 
    AND parent_object_id = OBJECT_ID('dbo.invoices')
)
BEGIN
    ALTER TABLE [dbo].[invoices] 
    DROP CONSTRAINT [CK_invoices_generationStatus];
    PRINT 'Dropped existing CK_invoices_generationStatus constraint';
END
GO

-- Add the new constraint with 'queued' included
ALTER TABLE [dbo].[invoices]
ADD CONSTRAINT [CK_invoices_generationStatus] 
CHECK ([generationStatus] IN ('not_started', 'queued', 'generated', 'error'));
GO

PRINT 'Added CK_invoices_generationStatus constraint with queued status';
GO

-- Verify the constraint
SELECT 
    CONSTRAINT_NAME,
    CHECK_CLAUSE
FROM INFORMATION_SCHEMA.CHECK_CONSTRAINTS
WHERE CONSTRAINT_NAME = 'CK_invoices_generationStatus';
GO
