-- 1. Blood Groups
INSERT OR IGNORE INTO blood_groups (id, group_code) VALUES
    (1, 'A+'),
    (2, 'A-'),
    (3, 'B+'),
    (4, 'B-'),
    (5, 'AB+'),
    (6, 'AB-'),
    (7, 'O+'),
    (8, 'O-');

-- 2. ABO/Rh Compatibility Matrix (priority 1 = exact, priority 2 = compatible donor)
INSERT OR IGNORE INTO blood_compatibility (recipient_group_id, donor_group_id, priority) VALUES
    -- O- (8) receives from O-
    (8, 8, 1),
    -- O+ (7) receives from O+, O-
    (7, 7, 1), (7, 8, 2),
    -- A- (2) receives from A-, O-
    (2, 2, 1), (2, 8, 2),
    -- A+ (1) receives from A+, A-, O+, O-
    (1, 1, 1), (1, 2, 2), (1, 7, 2), (1, 8, 2),
    -- B- (4) receives from B-, O-
    (4, 4, 1), (4, 8, 2),
    -- B+ (3) receives from B+, B-, O+, O-
    (3, 3, 1), (3, 4, 2), (3, 7, 2), (3, 8, 2),
    -- AB- (6) receives from AB-, A-, B-, O-
    (6, 6, 1), (6, 2, 2), (6, 4, 2), (6, 8, 2),
    -- AB+ (5) receives from all
    (5, 5, 1), (5, 6, 2), (5, 1, 2), (5, 2, 2), (5, 3, 2), (5, 4, 2), (5, 7, 2), (5, 8, 2);

-- 3. Sample Donors
INSERT OR IGNORE INTO donors (id, full_name, blood_group_id, date_of_birth, phone, email, city, last_donation_date, is_eligible) VALUES
    (1, 'Aarav Sharma', 8, '1994-03-15', '9876543210', 'aarav.sharma@example.com', 'Bengaluru', date('now', '-80 days'), 1),
    (2, 'Priya Nair', 1, '1997-07-22', '9876543211', 'priya.nair@example.com', 'Bengaluru', date('now', '-20 days'), 1),
    (3, 'Rohan Verma', 3, '1992-11-05', '9876543212', 'rohan.verma@example.com', 'Mysuru', date('now', '-95 days'), 1),
    (4, 'Sneha Iyer', 7, '1998-01-19', '9876543213', 'sneha.iyer@example.com', 'Bengaluru', date('now', '-120 days'), 1),
    (5, 'Vikram Patel', 5, '1990-06-30', '9876543214', 'vikram.patel@example.com', 'Hubballi', NULL, 1),
    (6, 'Ananya Rao', 2, '1996-09-12', '9876543215', 'ananya.rao@example.com', 'Bengaluru', date('now', '-65 days'), 1),
    (7, 'Karthik Menon', 4, '1993-12-03', '9876543216', 'karthik.menon@example.com', 'Mangaluru', date('now', '-10 days'), 1),
    (8, 'Meera Joshi', 6, '1995-04-28', '9876543217', 'meera.joshi@example.com', 'Bengaluru', NULL, 0);

-- 4. Sample Donation Records
INSERT OR IGNORE INTO donation_records (id, donor_id, donation_date, volume_ml, hemoglobin_level, component_type, screening_status, notes) VALUES
    (1, 1, date('now', '-80 days'), 450, 14.8, 'Whole Blood', 'passed', 'Routine camp donation'),
    (2, 2, date('now', '-20 days'), 450, 13.4, 'RBC', 'passed', 'Voluntary walk-in'),
    (3, 3, date('now', '-95 days'), 450, 15.1, 'Whole Blood', 'passed', 'Campus blood drive'),
    (4, 4, date('now', '-120 days'), 450, 13.9, 'Whole Blood', 'passed', 'Voluntary walk-in'),
    (5, 6, date('now', '-65 days'), 450, 13.2, 'Plasma', 'passed', 'Apheresis donation'),
    (6, 7, date('now', '-10 days'), 450, 14.5, 'RBC', 'passed', 'Emergency donor call');

-- 5. Sample Blood Inventory (mix of fresh, expiring soon, available, issued, expired)
INSERT OR IGNORE INTO blood_inventory (id, donation_id, blood_group_id, bag_code, component_type, collection_date, expiry_date, status) VALUES
    (1, 1, 8, 'BAG-2026-0001', 'Whole Blood', date('now', '-32 days'), date('now', '+3 days'), 'available'),
    (2, 2, 1, 'BAG-2026-0002', 'RBC', date('now', '-20 days'), date('now', '+22 days'), 'available'),
    (3, 3, 3, 'BAG-2026-0003', 'Whole Blood', date('now', '-30 days'), date('now', '+5 days'), 'available'),
    (4, 4, 7, 'BAG-2026-0004', 'Whole Blood', date('now', '-15 days'), date('now', '+20 days'), 'available'),
    (5, 5, 2, 'BAG-2026-0005', 'Plasma', date('now', '-65 days'), date('now', '+300 days'), 'available'),
    (6, 6, 4, 'BAG-2026-0006', 'RBC', date('now', '-10 days'), date('now', '+32 days'), 'available'),
    (7, NULL, 1, 'BAG-2026-0007', 'Whole Blood', date('now', '-10 days'), date('now', '+25 days'), 'available'),
    (8, NULL, 8, 'BAG-2026-0008', 'RBC', date('now', '-5 days'), date('now', '+37 days'), 'available'),
    (9, NULL, 7, 'BAG-2026-0009', 'Whole Blood', date('now', '-40 days'), date('now', '-5 days'), 'available'),
    (10, NULL, 3, 'BAG-2026-0010', 'RBC', date('now', '-18 days'), date('now', '+24 days'), 'issued');

-- 6. Sample Hospitals
INSERT OR IGNORE INTO hospitals (id, name, license_no, phone, city, address) VALUES
    (1, 'St. John Medical Center', 'LIC-KA-1001', '080-22065000', 'Bengaluru', 'Sarjapur Road, Koramangala'),
    (2, 'Manipal Hospital', 'LIC-KA-1002', '080-25024444', 'Bengaluru', '98 HAL Old Airport Road'),
    (3, 'Apollo Specialty Hospital', 'LIC-KA-1003', '080-26304050', 'Bengaluru', 'Bannerghatta Road'),
    (4, 'JSS Hospital', 'LIC-KA-1004', '0821-2335555', 'Mysuru', 'Mahatma Gandhi Road');

-- 7. Sample Hospital Requests
INSERT OR IGNORE INTO hospital_requests (id, hospital_id, blood_group_id, component_type, units_requested, units_fulfilled, urgency, status, notes) VALUES
    (1, 1, 1, 'Whole Blood', 2, 0, 'critical', 'pending', 'Emergency trauma surgery'),
    (2, 2, 8, 'RBC', 1, 0, 'urgent', 'pending', 'ICU neonatal requirement'),
    (3, 3, 3, 'RBC', 1, 1, 'routine', 'fulfilled', 'Scheduled orthopedic procedure');

-- 8. Sample Distribution Audit Record
INSERT OR IGNORE INTO blood_distribution (id, request_id, inventory_id, issued_at, issued_by, notes) VALUES
    (1, 3, 10, datetime('now', '-2 days'), 'Dr. Kavya Hegde', 'Cross-matched and dispatched via cold-chain');
