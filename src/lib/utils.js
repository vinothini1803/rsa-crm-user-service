const crypto = require("crypto");
const jsonwebtoken = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");

const pathToKey = path.join(__dirname, "..", "..", "certs", "id_rsa_priv.pem");
const PRIV_KEY = fs.readFileSync(pathToKey, "utf8");
const config = require("../config/config.json");
const axios = require("axios");
const { User } = require("../database/models");
const { Op } = require("sequelize");
const moment = require("moment-timezone");
const dotenv = require("dotenv");
const net = require('net');
dotenv.config();

//API with endpoint (Master);
const masterService = `${config.MasterService.host}:${config.MasterService.port}/${config.MasterService.version}/${config.MasterService.serviceAccess.master}`;
const endpointMaster = config.MasterService.endpoint;

const reportServiceUrl = `${config.reportService.host}:${config.reportService.port}/${config.reportService.version}/${config.reportService.serviceAccess.report}`;
const reportServiceEndpoint = config.reportService.endpoint;

/**
 * -------------- HELPER FUNCTIONS ----------------
 */

/**
 *
 * @param {*} password - The plain text password
 * @param {*} hash - The hash stored in the database
 * @param {*} salt - The salt stored in the database
 *
 * This function uses the crypto library to decrypt the hash using the salt and then compares
 * the decrypted hash/salt with the password that the user provided at login
 */
function validPassword(password, hash, salt) {
  const hashVerify = crypto
    .pbkdf2Sync(password, salt, 10000, 64, "sha512")
    .toString("hex");
  return hash === hashVerify;
}

function isPasswordExpired(expiredAt) {
  const passwordExpiredAt = moment
    .tz(expiredAt, "Asia/Kolkata")
    .format("YYYY-MM-DD HH:mm:ss");
  const currentDate = moment().tz("Asia/Kolkata").format("YYYY-MM-DD HH:mm:ss");
  return passwordExpiredAt < currentDate;
}

/**
 *
 * @param {*} password - The password string that the user inputs to the password field in the register form
 *
 * This function takes a plain text password and creates a salt and hash out of it.  Instead of storing the plaintext
 * password in the database, the salt and hash are stored for security
 *
 * ALTERNATIVE: It would also be acceptable to just use a hashing algorithm to make a hash of the plain text password.
 * You would then store the hashed password in the database and then re-hash it to verify later (similar to what we do here)
 */
function genPassword(password) {
  var salt = crypto.randomBytes(32).toString("hex");
  var genHash = crypto
    .pbkdf2Sync(password, salt, 10000, 64, "sha512")
    .toString("hex");

  return {
    salt: salt,
    hash: genHash,
  };
}

function setPasswordExpiration(roleId) {
  let passwordExpirationDays = process.env.OTHERS_PASSWORD_EXPIRATION_TIME;
  if (roleId == 3) {
    passwordExpirationDays = process.env.AGENT_PASSWORD_EXPIRATION_TIME;
  }
  return moment()
    .tz("Asia/Kolkata")
    .add(passwordExpirationDays, "days")
    .format("YYYY-MM-DD HH:mm:ss");
}

/**
 * @param {*} user - The user object.  We need this to set the JWT `sub` payload property to the MongoDB user ID
 */
function issueJWT(user) {
  const _id = user.dataValues.id;
  const _roleId = user.role.id;

  // const expiresIn = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
  const expiresIn = "24h";

  const payload = {
    sub: _id,
    role: _roleId,
    // iat: Date.now(),
    tokenVersion: user.dataValues.tokenVersion,
    userLogId: user.dataValues.userLogId ? user.dataValues.userLogId : null,
  };

  const signedToken = jsonwebtoken.sign(payload, PRIV_KEY, {
    expiresIn: expiresIn,
    algorithm: "RS256",
  });

  return {
    token: signedToken,
    expires: expiresIn,
    expiryDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // store in DB
  };
}

function verifyJWT(token) {
  try {
    const decoded = jsonwebtoken.verify(token, PRIV_KEY);
    user = decoded;
    return { user: user };
  } catch (e) {
    return false;
  }
}

function inValidateToken(token) {
  const authHeader = token;
  // const destroy = jsonwebtoken.destroy(token, PRIV_KEY);
  const destroy = jsonwebtoken.sign(authHeader, PRIV_KEY, {
    expiresIn: 1,
    algorithm: "RS256",
  });
  // const a = jsonwebtoken.sign(authHeader, "", { expiresIn: 1 }, (logout, err) => {
  if (destroy) {
    return true;
  } else {
    return err;
  }
  // });
}

function hashPassword(password, salt) {
  const hash = crypto
    .pbkdf2Sync(password, salt, 10000, 64, "sha512")
    .toString("hex");
  return hash;
}

function checkPassword(password, storedHash, storedSalt) {
  const hashToCheck = hashPassword(password, storedSalt);
  return hashToCheck === storedHash;
}

async function getCityDetail(cityId) {
  try {
    const getCityDetail = await axios.post(
      `${masterService}/${endpointMaster.cities.getById}`,
      {
        id: cityId,
      }
    );
    return getCityDetail;
  } catch (error) {
    throw error;
  }
}

// async function getRegionalManagers(user) {
//   try {
//     let regionalManagers = [];
//     //ZONAL MANAGER
//     if (user.roleId == 11) {
//       regionalManagers = await User.findAll({
//         attributes: ["id", "name"],
//         where: {
//           serviceZmId: user.id,
//         },
//       });
//     }

//     //NATIONAL MANAGER
//     if (user.roleId == 12) {
//       const zonalManagers = await User.findAll({
//         attributes: ["id", "name"],
//         where: {
//           serviceNmId: user.id,
//         },
//       });
//       const zonalManagerIds = zonalManagers.map(
//         (zonalManager) => zonalManager.id
//       );

//       regionalManagers = await User.findAll({
//         attributes: ["id", "name"],
//         where: {
//           serviceZmId: {
//             [Op.in]: zonalManagerIds,
//           },
//         },
//       });
//     }

//     if (regionalManagers.length == 0) {
//       return {
//         success: false,
//         error: "Regional managers not found",
//       };
//     }
//     return {
//       success: true,
//       data: regionalManagers,
//     };
//   } catch (error) {
//     throw error;
//   }
// }

//FOR MANAGER APP
async function getRegionalManagers(user) {
  try {
    let rmIds = [];
    //SERVICE REGIONAL MANAGER
    if (user.roleId == 6) {
      const regionalManagers = await User.findAll({
        attributes: ["id"],
        where: {
          id: user.id,
        },
        paranoid: false,
      });

      if (regionalManagers.length > 0) {
        rmIds.push(
          ...regionalManagers.map((regionalManager) => regionalManager.id)
        );
      }
    }

    //SERVICE ZONAL MANAGER
    if (user.roleId == 11) {
      const regionalManagers = await User.findAll({
        attributes: ["id"],
        where: {
          serviceZmId: user.id,
        },
        paranoid: false,
      });

      if (regionalManagers.length > 0) {
        rmIds.push(
          ...regionalManagers.map((regionalManager) => regionalManager.id)
        );
      }
    }

    //SERVICE NATIONAL MANAGER
    if (user.roleId == 12) {
      const zonalManagers = await User.findAll({
        attributes: ["id"],
        where: {
          serviceNmId: user.id,
        },
        paranoid: false,
      });

      if (zonalManagers.length > 0) {
        const zonalManagerIds = zonalManagers.map(
          (zonalManager) => zonalManager.id
        );
        const regionalManagers = await User.findAll({
          attributes: ["id"],
          where: {
            serviceZmId: {
              [Op.in]: zonalManagerIds,
            },
          },
          paranoid: false,
        });

        if (regionalManagers.length > 0) {
          rmIds.push(
            ...regionalManagers.map((regionalManager) => regionalManager.id)
          );
        }
      }
    }

    //IF LOGGED IN USER HAS REPLACEMENT THEN GET RELEVANT MANAGER DETAILS
    const replacementRequestUsers = await User.findAll({
      attributes: ["id", "roleId"],
      where: {
        replacementUserId: user.id,
      },
      paranoid: false,
    });

    const replacementRmIds = [];
    const replacementRequestZmIds = [];
    const replacementRequestNmIds = [];
    if (replacementRequestUsers.length > 0) {
      for (const replacementRequestUser of replacementRequestUsers) {
        //SERVICE REGIONAL MANAGER
        if (replacementRequestUser.roleId == 6) {
          replacementRmIds.push(replacementRequestUser.id);
        }

        //SERVICE ZONAL MANAGER
        if (replacementRequestUser.roleId == 11) {
          replacementRequestZmIds.push(replacementRequestUser.id);
        }

        //SERVICE NATIONAL MANAGER
        if (replacementRequestUser.roleId == 12) {
          replacementRequestNmIds.push(replacementRequestUser.id);
        }
      }
    }

    if (replacementRequestZmIds.length > 0) {
      const regionalManagersBasedOnZm = await User.findAll({
        attributes: ["id"],
        where: {
          serviceZmId: {
            [Op.in]: replacementRequestZmIds,
          },
        },
        paranoid: false,
      });

      if (regionalManagersBasedOnZm.length > 0) {
        replacementRmIds.push(...regionalManagersBasedOnZm.map((rm) => rm.id));
      }
    }

    if (replacementRequestNmIds.length > 0) {
      const zonalManagersBasedOnNm = await User.findAll({
        attributes: ["id"],
        where: {
          serviceNmId: {
            [Op.in]: replacementRequestNmIds,
          },
        },
        paranoid: false,
      });

      if (zonalManagersBasedOnNm.length > 0) {
        const zonalManagerPrimaryIds = zonalManagersBasedOnNm.map(
          (zm) => zm.id
        );
        const regionalManagerBasedOnZm = await User.findAll({
          attributes: ["id"],
          where: {
            serviceZmId: {
              [Op.in]: zonalManagerPrimaryIds,
            },
          },
          paranoid: false,
        });
        if (regionalManagerBasedOnZm.length > 0) {
          replacementRmIds.push(...regionalManagerBasedOnZm.map((rm) => rm.id));
        }
      }
    }

    // console.log("rmIds");
    // console.log(rmIds);

    // console.log("replacementRmIds");
    // console.log(replacementRmIds);
    const rmPrimaryIds = [...new Set([...rmIds, ...replacementRmIds])];
    const regionalManagerDetails = await User.findAll({
      attributes: ["id", "name"],
      where: {
        id: {
          [Op.in]: rmPrimaryIds,
        },
      },
      paranoid: false,
    });

    if (regionalManagerDetails.length == 0) {
      return {
        success: false,
        error: "Regional managers not found",
      };
    }
    return {
      success: true,
      data: regionalManagerDetails,
    };
  } catch (error) {
    throw error;
  }
}

async function getZmAndNmOfRegionalManager(rmId) {
  try {
    const regionalManager = await User.findOne({
      attributes: ["id", "serviceZmId"],
      where: {
        id: rmId,
        roleId: 6, //Regional Manager
      },
      include: [
        {
          model: User,
          as: "serviceZm",
          attributes: ["id", "serviceNmId"],
          required: false,
          include: [
            {
              model: User,
              as: "serviceNm",
              attributes: ["id"],
              required: false,
            },
          ],
        },
      ],
    });
    if (!regionalManager) {
      return {
        success: false,
        error: "Regional manager not found",
      };
    }

    const zonalManager = regionalManager.dataValues.serviceZm
      ? regionalManager.dataValues.serviceZm
      : null;
    const nationalManager =
      zonalManager && zonalManager.dataValues.serviceNm
        ? zonalManager.dataValues.serviceNm
        : null;

    return {
      success: true,
      data: {
        regionalManager: regionalManager,
        zonalManager: zonalManager ? zonalManager : null,
        nationalManager: nationalManager ? nationalManager : null,
      },
    };
  } catch (error) {
    throw error;
  }
}

async function getExcelImportColumns(importConfigurations) {
  try {
    if (importConfigurations.length == 0) {
      return {
        success: false,
        error: "Import configurations not found for this import type",
      };
    }

    const columns = importConfigurations.map((importConfiguration) => {
      return importConfiguration.excelColumnName;
    });

    return {
      success: true,
      data: columns,
    };
  } catch (error) {
    return {
      success: false,
      error: error?.message,
    };
  }
}

async function validateExcelImport(payload) {
  try {
    if (payload.sheetDetails && payload.sheetDetails["data"].length == 0) {
      return {
        success: false,
        error: "File data not found",
      };
    }

    const requiredImportConfigurations = payload.importConfiguration.filter(
      (importConfiguration) => importConfiguration.isRequired == 1
    );

    const mandatoryFields = requiredImportConfigurations.map(
      (config) => config.excelColumnName
    );

    const headers = payload.sheetDetails["headers"];
    const missingFields = [];
    mandatoryFields.forEach((mandatoryField) => {
      if (!headers.includes(mandatoryField)) {
        missingFields.push(mandatoryField);
      }
    });

    if (missingFields.length > 0) {
      return {
        success: false,
        error: `Invalid file mandatory fields are missing - ${missingFields.join(
          ", "
        )}`,
      };
    }

    return {
      success: true,
      message: "Valid file",
    };
  } catch (error) {
    return {
      success: false,
      error: error?.message,
    };
  }
}

function validateEmail(email) {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email);
}

async function createReportSyncTableRecord(tableName,entityIds) {
    try {
      if (entityIds.length == 0) {
        return {
          success: false,
          error: "Entity ids required",
        };
      }

      const response = await axios.post(
        `${reportServiceUrl}/${reportServiceEndpoint.createReportSyncTableRecord}`,
        {
          tableName: tableName,
          entityIds: entityIds,
        }
      );

      if (!response.data.success) {
        return response.data;
      }

      return {
        success: true,
        message: "Processed successfully",
      };
    } catch (error) {
      return {
        success: false,
        error: error?.message,
      };
    }
}

function isValidIP(ip) {
  if (!ip || typeof ip !== 'string') return false;
  // Remove port if present
  const ipWithoutPort = ip.split(':')[0];
  return net.isIP(ipWithoutPort) !== 0;
}
 

function isPrivateIP(ip) {
  if (!ip) return false;
  
  const ipv4Private = [
    /^10\./,
    /^172\.(1[6-9]|2[0-9]|3[01])\./,
    /^192\.168\./,
    /^127\./,
    /^169\.254\./,
    /^0\./
  ];
  
  const ipv6Private = [
    /^::1$/,
    /^fe80:/,
    /^fc00:/,
    /^fd00:/
  ];
  
  return ipv4Private.some(regex => regex.test(ip)) || 
         ipv6Private.some(regex => regex.test(ip));
}

function extractIPFromHeader(headerValue, allowPrivate = false) {
  if (!headerValue) return null;
  
  const ips = headerValue.split(',').map(ip => ip.trim());
  let firstValidIP = null;
  
  // First pass: try to find a public IP
  for (const ip of ips) {
    const cleanIP = ip.split(':')[0];
    if (isValidIP(cleanIP)) {
      if (!isPrivateIP(cleanIP)) {
        // Found a public IP, return it immediately
        return cleanIP;
      } else if (!firstValidIP) {
        // Store first valid private IP as fallback
        firstValidIP = cleanIP;
      }
    }
  }
  
  // If no public IP found and allowPrivate is true, return first valid private IP
  if (allowPrivate && firstValidIP) {
    return firstValidIP;
  }
  
  return null;
}

function getClientIP(req, options = {}) {
  const { 
    trustProxy = true, 
    allowPrivate = false 
  } = options;

  let clientIP = null;

  const headersToCheck = [
    'x-real-ip',
    'x-forwarded-for',
    'cf-connecting-ip',
    'fastly-client-ip',
    'x-client-ip',
    'x-cluster-client-ip',
    'x-forwarded',
    'forwarded-for',
    'forwarded'
  ];

  // DEBUG: Log headers in development and UAT/test environments
  const isDebugMode = process.env.NODE_ENV === 'development' || 
                      process.env.NODE_ENV === 'test' || 
                      process.env.NODE_ENV === 'uat';
  
  if (isDebugMode) {
    console.log('=== IP Detection Debug ===');
    console.log('NODE_ENV:', process.env.NODE_ENV);
    console.log('Options:', JSON.stringify(options, null, 2));
    console.log('All headers:', JSON.stringify(req.headers, null, 2));
    console.log('req.ip:', req.ip);
    console.log('Socket address:', req.connection?.remoteAddress || req.socket?.remoteAddress);
  }

  // PRIORITY 1: Check headers first (most reliable when behind proxy/API Gateway)
  // Headers contain the original client IP forwarded by proxy
  if (trustProxy) {
    for (const header of headersToCheck) {
      const headerValue = req.headers[header];
      if (headerValue) {
        // Try to extract IP, allowing private IPs as fallback if allowPrivate is true
        clientIP = extractIPFromHeader(headerValue, allowPrivate);
        if (clientIP) {
          if (isDebugMode) {
            console.log(`IP found in header '${header}':`, clientIP);
            console.log('Is private IP:', isPrivateIP(clientIP));
          }
          break;
        }
      }
    }
  }

  // PRIORITY 2: Try Express's built-in req.ip (works when trust proxy is enabled)
  if (!clientIP && req.ip && isValidIP(req.ip)) {
    clientIP = req.ip;
    if (isDebugMode) {
      console.log('IP found from req.ip:', clientIP);
    }
  }

  // Last resort: try socket connection
  if (!clientIP) {
    // Try multiple ways to get connection remote address
    const socketAddress = req.connection?.remoteAddress || 
                         req.socket?.remoteAddress ||
                         req.info?.remoteAddress ||
                         (req.connection && req.connection.socket && req.connection.socket.remoteAddress);
    
    if (socketAddress) {
      clientIP = socketAddress;
      
      // Handle IPv6-mapped IPv4 addresses
      if (clientIP && clientIP.startsWith('::ffff:')) {
        clientIP = clientIP.substring(7);
      }

      if (isDebugMode && clientIP) {
        console.log('IP from socket connection:', clientIP);
        console.log('Is private IP:', isPrivateIP(clientIP));
      }
    }
  }

  // Validate and process the IP
  if (clientIP && isValidIP(clientIP)) {
    // If private IP and allowPrivate is false, check if we should filter it
    if (!allowPrivate && isPrivateIP(clientIP)) {
      // In production, if we only have private IP, we might want to accept it
      // Check if we should allow private IPs as last resort
      const allowPrivateAsFallback = process.env.ALLOW_PRIVATE_IP_FALLBACK === 'true';
      
      if (!allowPrivateAsFallback) {
        if (isDebugMode) {
          console.log('WARNING: Private IP detected and filtered out:', clientIP);
          console.log('Set allowPrivate: true or ALLOW_PRIVATE_IP_FALLBACK=true to allow private IPs');
        }
        // Don't return null - return the private IP anyway as it's better than nothing
        // The application can decide what to do with it
        if (isDebugMode) {
          console.log('Returning private IP anyway as fallback');
        }
      } else {
        if (isDebugMode) {
          console.log('WARNING: Private IP accepted as fallback:', clientIP);
        }
      }
    }
    
    if (isDebugMode) {
      console.log('Final IP returned:', clientIP);
      console.log('======================');
    }
    return clientIP;
  }

  if (isDebugMode) {
    console.log('WARNING: No valid IP found');
    console.log('======================');
  }

  // Return null if no valid IP found
  return null;
}

module.exports.validPassword = validPassword;
module.exports.genPassword = genPassword;
module.exports.issueJWT = issueJWT;
module.exports.verifyJWT = verifyJWT;
module.exports.inValidateToken = inValidateToken;
module.exports.hashPassword = hashPassword;
module.exports.checkPassword = checkPassword;
module.exports.getCityDetail = getCityDetail;
module.exports.getRegionalManagers = getRegionalManagers;
module.exports.getZmAndNmOfRegionalManager = getZmAndNmOfRegionalManager;
module.exports.getExcelImportColumns = getExcelImportColumns;
module.exports.validateExcelImport = validateExcelImport;
module.exports.setPasswordExpiration = setPasswordExpiration;
module.exports.isPasswordExpired = isPasswordExpired;
module.exports.validateEmail = validateEmail;
module.exports.createReportSyncTableRecord = createReportSyncTableRecord;
module.exports.getClientIP = getClientIP;
