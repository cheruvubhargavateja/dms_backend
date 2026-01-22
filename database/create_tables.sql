-- =============================================
-- Database Tables Creation Script for Azure SQL
-- =============================================
-- Run this script if you want to create tables manually
-- or if you're in production and want to avoid auto-sync

-- =============================================
-- 1. Create Users Table
-- =============================================
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[users]') AND type in (N'U'))
BEGIN
    CREATE TABLE [dbo].[users] (
        [id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID(),
        [email] NVARCHAR(255) NOT NULL,
        [password] NVARCHAR(255) NOT NULL,
        [firstName] NVARCHAR(100) NOT NULL,
        [lastName] NVARCHAR(100) NOT NULL,
        [isActive] BIT NOT NULL DEFAULT 1,
        [createdAt] DATETIME2 NOT NULL DEFAULT GETDATE(),
        [updatedAt] DATETIME2 NOT NULL DEFAULT GETDATE(),
        CONSTRAINT [PK_users] PRIMARY KEY CLUSTERED ([id] ASC),
        CONSTRAINT [UQ_users_email] UNIQUE NONCLUSTERED ([email])
    );
    
    -- Create index on email for faster lookups
    CREATE NONCLUSTERED INDEX [IX_users_email] ON [dbo].[users] ([email]);
    
    PRINT 'Users table created successfully';
END
ELSE
BEGIN
    PRINT 'Users table already exists';
END
GO

-- =============================================
-- 2. Create Invoices Table
-- =============================================
-- Resolve userId SQL type dynamically so it matches the existing users.id column
DECLARE @userIdType NVARCHAR(128);
DECLARE @userIdLength NVARCHAR(50) = '';

SELECT 
    @userIdType = DATA_TYPE,
    @userIdLength = CASE 
        WHEN DATA_TYPE IN ('nvarchar', 'varchar', 'char', 'nchar') 
            THEN '(' + CASE WHEN CHARACTER_MAXIMUM_LENGTH = -1 THEN 'MAX' ELSE CAST(CHARACTER_MAXIMUM_LENGTH AS NVARCHAR(10)) END + ')'
        WHEN DATA_TYPE IN ('decimal', 'numeric') 
            THEN '(' + CAST(NUMERIC_PRECISION AS NVARCHAR(10)) + ',' + CAST(NUMERIC_SCALE AS NVARCHAR(10)) + ')'
        WHEN DATA_TYPE IN ('varbinary', 'binary') 
            THEN '(' + CASE WHEN CHARACTER_MAXIMUM_LENGTH = -1 THEN 'MAX' ELSE CAST(CHARACTER_MAXIMUM_LENGTH AS NVARCHAR(10)) END + ')'
        ELSE ''
    END
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = 'dbo' AND TABLE_NAME = 'users' AND COLUMN_NAME = 'id';

IF @userIdType IS NULL
BEGIN
    RAISERROR('users.id column not found. Cannot create invoices table.', 16, 1);
    RETURN;
END

DECLARE @userIdSqlType NVARCHAR(200) = @userIdType + @userIdLength;

IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'[dbo].[invoices]') AND type in (N'U'))
BEGIN
    DECLARE @sql NVARCHAR(MAX) = N'
        CREATE TABLE [dbo].[invoices] (
            [id] UNIQUEIDENTIFIER NOT NULL DEFAULT NEWID(),
            [invoiceNumber] NVARCHAR(100) NOT NULL,
            [companyName] NVARCHAR(255) NULL,
            [departingAddressJson] NVARCHAR(MAX) NULL,
            [destinationAddressJson] NVARCHAR(MAX) NULL,
            [itemsJson] NVARCHAR(MAX) NULL,
            [amount] DECIMAL(10, 2) NOT NULL,
            [status] NVARCHAR(20) NOT NULL DEFAULT ''pending'',
            [enteredAt] DATETIME2 NOT NULL DEFAULT GETDATE(),
            [pickupAt] DATETIME2 NOT NULL DEFAULT DATEADD(day, 1, GETDATE()),
            [expectedEmailAt] DATETIME2 NULL,
            [generationStatus] NVARCHAR(20) NOT NULL DEFAULT ''not_started'',
            [emailStatus] NVARCHAR(20) NOT NULL DEFAULT ''not_scheduled'',
            [pdfBlobPath] NVARCHAR(1024) NULL,
            [pdfGeneratedAt] DATETIME2 NULL,
            [generationAttempts] INT NOT NULL DEFAULT 0,
            [generationLastError] NVARCHAR(MAX) NULL,
            [emailTo] NVARCHAR(320) NULL,
            [emailSentAt] DATETIME2 NULL,
            [emailAttempts] INT NOT NULL DEFAULT 0,
            [emailLastError] NVARCHAR(MAX) NULL,
            [nextAttemptAt] DATETIME2 NULL,
            [lockedAt] DATETIME2 NULL,
            [lockedBy] NVARCHAR(100) NULL,
            [userId] ' + @userIdSqlType + ' NOT NULL,
            [createdAt] DATETIME2 NOT NULL DEFAULT GETDATE(),
            [updatedAt] DATETIME2 NOT NULL DEFAULT GETDATE(),
            CONSTRAINT [PK_invoices] PRIMARY KEY CLUSTERED ([id] ASC),
            CONSTRAINT [UQ_invoices_invoiceNumber] UNIQUE NONCLUSTERED ([invoiceNumber]),
            CONSTRAINT [FK_invoices_userId] FOREIGN KEY ([userId]) 
                REFERENCES [dbo].[users] ([id]) 
                ON DELETE CASCADE 
                ON UPDATE CASCADE,
            CONSTRAINT [CK_invoices_status] CHECK ([status] IN (''pending'', ''paid'', ''cancelled'')),
            CONSTRAINT [CK_invoices_generationStatus] CHECK ([generationStatus] IN (''not_started'', ''queued'', ''generated'', ''error'')),
            CONSTRAINT [CK_invoices_emailStatus] CHECK ([emailStatus] IN (''not_scheduled'', ''scheduled'', ''sent'', ''error''))
        );
        
        CREATE NONCLUSTERED INDEX [IX_invoices_userId] ON [dbo].[invoices] ([userId]);
        CREATE NONCLUSTERED INDEX [IX_invoices_invoiceNumber] ON [dbo].[invoices] ([invoiceNumber]);
        CREATE NONCLUSTERED INDEX [IX_invoices_generationStatus_nextAttemptAt] ON [dbo].[invoices] ([generationStatus], [nextAttemptAt]);
        CREATE NONCLUSTERED INDEX [IX_invoices_emailStatus_expectedEmailAt] ON [dbo].[invoices] ([emailStatus], [expectedEmailAt]);
    ';

    EXEC sp_executesql @sql;
    PRINT 'Invoices table created successfully';
END
ELSE
BEGIN
    PRINT 'Invoices table already exists';
END
GO

-- =============================================
-- Verification
-- =============================================
SELECT 
    'Tables created:' AS Status,
    TABLE_NAME AS TableName
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_SCHEMA = 'dbo' 
    AND TABLE_NAME IN ('users', 'invoices')
ORDER BY TABLE_NAME;
GO
